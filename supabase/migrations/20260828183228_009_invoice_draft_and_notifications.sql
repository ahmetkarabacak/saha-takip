-- FATURA TASLAGI URET
create or replace function public.create_invoice_draft(p_work_order_id uuid)
returns public.invoices language plpgsql security definer set search_path = public as $$
declare
  v_wo record;
  v_inv public.invoices;
  v_no text;
  v_seq int;
  v_labor numeric;
begin
  select w.*, c.name as customer_name, c.payment_term_days, s.name as site_name, e.code as elevator_code
  into v_wo
  from public.work_orders w
  left join public.customers c on c.id = w.customer_id
  left join public.sites s on s.id = w.site_id
  left join public.elevators e on e.id = w.elevator_id
  where w.id = p_work_order_id;

  if v_wo is null then raise exception 'Is emri bulunamadi'; end if;
  if v_wo.customer_id is null then raise exception 'Is emrinde musteri tanimli degil'; end if;
  if v_wo.invoice_id is not null then
    select * into v_inv from public.invoices where id = v_wo.invoice_id;
    return v_inv;
  end if;

  select count(*)::int + 1 into v_seq from public.invoices where organization_id = v_wo.organization_id;
  v_no := 'FT-' || to_char(now(),'YYYY') || '-' || lpad(v_seq::text, 5, '0');

  insert into public.invoices (organization_id, invoice_no, customer_id, work_order_id, status, issue_date, due_date, notes, created_by)
  values (v_wo.organization_id, v_no, v_wo.customer_id, v_wo.id, 'draft', current_date,
          current_date + coalesce(v_wo.payment_term_days, 30),
          concat_ws(' / ', v_wo.wo_number, v_wo.site_name, v_wo.elevator_code), auth.uid())
  returning * into v_inv;

  v_labor := round(coalesce(v_wo.labor_minutes,0)/60.0 * coalesce(v_wo.labor_rate,0), 2);
  if v_labor > 0 then
    insert into public.invoice_lines (organization_id, invoice_id, description, quantity, unit, unit_price, tax_rate, sort_order)
    values (v_wo.organization_id, v_inv.id,
            'Iscilik (' || coalesce(v_wo.labor_minutes,0) || ' dk)',
            round(coalesce(v_wo.labor_minutes,0)/60.0, 2), 'saat', coalesce(v_wo.labor_rate,0), v_wo.tax_rate, 0);
  end if;

  insert into public.invoice_lines (organization_id, invoice_id, description, quantity, unit, unit_price, tax_rate, sort_order)
  select v_wo.organization_id, v_inv.id, m.name_snapshot, m.quantity, m.unit, m.unit_price, m.tax_rate,
         row_number() over (order by m.created_at) + 1
  from public.work_order_materials m
  where m.work_order_id = p_work_order_id and not m.is_warranty;

  update public.invoices i
  set subtotal = t.sub,
      tax_total = t.tax,
      total = t.sub + t.tax
  from (
    select coalesce(sum(line_total),0) as sub,
           coalesce(sum(line_total * tax_rate / 100.0),0) as tax
    from public.invoice_lines where invoice_id = v_inv.id
  ) t
  where i.id = v_inv.id
  returning i.* into v_inv;

  update public.work_orders set invoice_id = v_inv.id, status = 'invoiced' where id = p_work_order_id;

  return v_inv;
end $$;

-- Bildirim kuyruguna at
create or replace function public.queue_notification(
  p_org uuid, p_channel public.notification_channel, p_recipient text, p_body text,
  p_work_order_id uuid default null, p_customer_id uuid default null,
  p_template text default null, p_media_url text default null
) returns uuid language plpgsql security definer set search_path = public as $$
declare v_id uuid;
begin
  if p_recipient is null or length(trim(p_recipient)) = 0 then return null; end if;
  insert into public.notifications (organization_id, channel, recipient, body, work_order_id, customer_id, template, media_url)
  values (p_org, p_channel, p_recipient, p_body, p_work_order_id, p_customer_id, p_template, p_media_url)
  returning id into v_id;
  return v_id;
end $$;

-- Atama ve tamamlanmada otomatik musteri bilgilendirmesi
create or replace function public.wo_notify()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_phone text;
  v_tech text;
  v_site text;
  v_eta text;
begin
  select coalesce(s.contact_phone, c.contact_phone, c.phone), s.name
    into v_phone, v_site
  from public.work_orders w
  left join public.sites s on s.id = w.site_id
  left join public.customers c on c.id = w.customer_id
  where w.id = new.id;

  select full_name into v_tech from public.technicians where id = new.assigned_technician_id;

  -- Teknisyen yola cikti -> SMS
  if new.status = 'en_route' and old.status is distinct from 'en_route' then
    v_eta := to_char((now() + interval '25 minutes') at time zone 'Europe/Istanbul', 'HH24:MI');
    perform public.queue_notification(
      new.organization_id, 'sms', v_phone,
      'Teknisyenimiz ' || coalesce(v_tech,'ekibimiz') || ' yaklasik ' || v_eta ||
      ' saatinde ' || coalesce(v_site,'adresinizde') || ' olacak. Is emri: ' || new.wo_number,
      new.id, new.customer_id, 'en_route');
  end if;

  -- Is tamamlandi -> WhatsApp servis raporu
  if new.status = 'completed' and old.status is distinct from 'completed' then
    perform public.queue_notification(
      new.organization_id, 'whatsapp', v_phone,
      'Servis tamamlandi. Is emri ' || new.wo_number || ' · Sure: ' ||
      coalesce(new.duration_minutes, 0) || ' dk. Servis raporu ektedir.',
      new.id, new.customer_id, 'completed');
  end if;

  return new;
end $$;

create trigger trg_wo_notify after update on public.work_orders
  for each row execute function public.wo_notify();
