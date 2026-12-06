-- Faturada iscilik satiri cikmiyordu: is emrine saatlik ucret hic gecmiyordu.
-- Saatlik iscilik ucreti ve minimum ucretlendirme firma ayarindan gelir.
alter table public.organizations
  add column if not exists default_labor_rate numeric(10,2) not null default 850,
  add column if not exists min_labor_minutes int not null default 60;

update public.organizations set default_labor_rate = 850, min_labor_minutes = 60
where default_labor_rate is null;

create or replace function public.wo_before_insert()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_minutes int;
  v_rate numeric;
begin
  if new.wo_number is null then
    new.wo_number := public.next_wo_number(new.organization_id);
  end if;

  if new.type = 'entrapment' then
    new.is_entrapment := true;
    new.priority := 'critical';
  end if;

  -- Iscilik ucreti firma ayarindan
  if coalesce(new.labor_rate, 0) = 0 then
    select default_labor_rate into v_rate from public.organizations where id = new.organization_id;
    new.labor_rate := coalesce(v_rate, 0);
  end if;

  if new.sla_due_at is null then
    v_minutes := case
      when new.type = 'entrapment' then 30
      when new.priority = 'critical' then 60
      when new.type = 'breakdown' and new.priority = 'high' then 120
      when new.type = 'breakdown' then 240
      when new.type = 'maintenance' then 1440
      else 480
    end;
    if new.contract_id is not null then
      select case when new.type = 'entrapment' then c.entrapment_response_minutes
                  else c.response_time_minutes end
        into v_minutes
      from public.contracts c where c.id = new.contract_id;
    end if;
    new.sla_due_at := now() + make_interval(mins => coalesce(v_minutes, 240));
  end if;

  return new;
end $$;

-- Tutar hesabinda minimum ucretlendirme uygulanir (asansor sektorunde
-- 10 dakikalik is de en az 1 saat olarak faturalanir).
create or replace function public.recalc_work_order_total(p_work_order_id uuid)
returns void language plpgsql security definer set search_path = public as $$
declare
  v_min int;
  v_billable_minutes numeric;
  v_materials numeric;
  v_labor numeric;
  v_wo record;
begin
  select w.*, o.min_labor_minutes into v_wo
  from public.work_orders w
  join public.organizations o on o.id = w.organization_id
  where w.id = p_work_order_id;
  if v_wo is null then return; end if;

  v_min := coalesce(v_wo.min_labor_minutes, 60);
  v_billable_minutes := greatest(coalesce(v_wo.labor_minutes, 0), v_min);
  v_labor := round(v_billable_minutes / 60.0 * coalesce(v_wo.labor_rate, 0), 2);
  select coalesce(sum(total), 0) into v_materials
  from public.work_order_materials where work_order_id = p_work_order_id;

  update public.work_orders
  set materials_total = v_materials,
      labor_total = v_labor,
      total_amount = round((v_materials + v_labor - coalesce(discount, 0))
                           * (1 + coalesce(tax_rate, 0) / 100.0), 2)
  where id = p_work_order_id;
end $$;

-- Fatura taslaginda iscilik satiri her zaman olusur
create or replace function public.create_invoice_draft(p_work_order_id uuid)
returns public.invoices language plpgsql security definer set search_path = public as $$
declare
  v_wo record; v_inv public.invoices; v_no text; v_seq int;
  v_billable_minutes numeric; v_min int;
  v_org uuid := public.current_org_id();
begin
  if v_org is null or public.current_role() not in ('owner','admin','accountant') then
    raise exception 'Bu islem icin yetkiniz yok' using errcode = '42501';
  end if;

  select w.*, c.name as customer_name, c.payment_term_days, s.name as site_name,
         e.code as elevator_code, o.min_labor_minutes
  into v_wo
  from public.work_orders w
  join public.organizations o on o.id = w.organization_id
  left join public.customers c on c.id = w.customer_id
  left join public.sites s on s.id = w.site_id
  left join public.elevators e on e.id = w.elevator_id
  where w.id = p_work_order_id and w.organization_id = v_org;

  if v_wo is null then raise exception 'Is emri bulunamadi' using errcode = '42501'; end if;
  if v_wo.customer_id is null then raise exception 'Is emrinde musteri tanimli degil'; end if;
  if v_wo.invoice_id is not null then
    select * into v_inv from public.invoices where id = v_wo.invoice_id;
    return v_inv;
  end if;

  select count(*)::int + 1 into v_seq from public.invoices where organization_id = v_org;
  v_no := 'FT-' || to_char(now(),'YYYY') || '-' || lpad(v_seq::text, 5, '0');

  insert into public.invoices (organization_id, invoice_no, customer_id, work_order_id, status,
                               issue_date, due_date, notes, created_by)
  values (v_org, v_no, v_wo.customer_id, v_wo.id, 'draft', current_date,
          current_date + coalesce(v_wo.payment_term_days, 30),
          concat_ws(' / ', v_wo.wo_number, v_wo.site_name, v_wo.elevator_code), auth.uid())
  returning * into v_inv;

  v_min := coalesce(v_wo.min_labor_minutes, 60);
  v_billable_minutes := greatest(coalesce(v_wo.labor_minutes, 0), v_min);

  if coalesce(v_wo.labor_rate, 0) > 0 then
    insert into public.invoice_lines (organization_id, invoice_id, description, quantity, unit,
                                      unit_price, tax_rate, sort_order)
    values (v_org, v_inv.id,
            'Iscilik (' || coalesce(v_wo.labor_minutes, 0) || ' dk, asgari ' || v_min || ' dk)',
            round(v_billable_minutes / 60.0, 2), 'saat', v_wo.labor_rate, v_wo.tax_rate, 0);
  end if;

  insert into public.invoice_lines (organization_id, invoice_id, description, quantity, unit,
                                    unit_price, tax_rate, sort_order)
  select v_org, v_inv.id, m.name_snapshot, m.quantity, m.unit, m.unit_price, m.tax_rate,
         row_number() over (order by m.created_at) + 1
  from public.work_order_materials m
  where m.work_order_id = p_work_order_id and not m.is_warranty;

  update public.invoices i
  set subtotal = t.sub, tax_total = t.tax, total = t.sub + t.tax
  from (select coalesce(sum(line_total),0) as sub,
               coalesce(sum(line_total * tax_rate / 100.0),0) as tax
        from public.invoice_lines where invoice_id = v_inv.id) t
  where i.id = v_inv.id
  returning i.* into v_inv;

  update public.work_orders set invoice_id = v_inv.id, status = 'invoiced' where id = p_work_order_id;
  return v_inv;
end $$;
