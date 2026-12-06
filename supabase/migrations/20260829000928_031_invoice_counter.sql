-- B3: create_invoice_draft numarayi count(*)+1 ile uretiyordu; iki kullanici ayni anda
-- fatura keserse ayni numarayi alip biri hata verirdi. Is emri sayacinda (wo_counters)
-- kullanilan atomik desene geciliyor.
create table public.invoice_counters (
  organization_id uuid not null references public.organizations(id) on delete cascade,
  year int not null,
  last_seq int not null default 0,
  primary key (organization_id, year)
);
alter table public.invoice_counters enable row level security;
create policy invoice_counters_read on public.invoice_counters for select to authenticated
  using (organization_id = public.current_org_id());

create or replace function public.next_invoice_number(p_org uuid)
returns text language plpgsql security definer set search_path = public as $$
declare
  v_year int := extract(year from (now() at time zone 'Europe/Istanbul'));
  v_seq int;
begin
  insert into public.invoice_counters (organization_id, year, last_seq)
  values (p_org, v_year, 1)
  on conflict (organization_id, year)
  do update set last_seq = public.invoice_counters.last_seq + 1
  returning last_seq into v_seq;
  return 'FT-' || v_year || '-' || lpad(v_seq::text, 5, '0');
end $$;
revoke all on function public.next_invoice_number(uuid) from public, anon, authenticated;

-- Mevcut sayacı bugüne kadar üretilmiş en yüksek fatura numarasından başlat
insert into public.invoice_counters (organization_id, year, last_seq)
select organization_id, extract(year from created_at)::int,
       max((regexp_match(invoice_no, 'FT-\d{4}-(\d+)'))[1]::int)
from public.invoices
where invoice_no ~ '^FT-\d{4}-\d+$'
group by organization_id, extract(year from created_at)::int
on conflict (organization_id, year) do update set last_seq = excluded.last_seq;

create or replace function public.create_invoice_draft(p_work_order_id uuid)
returns public.invoices language plpgsql security definer set search_path = public as $$
declare
  v_wo record; v_inv public.invoices; v_no text;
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

  v_no := public.next_invoice_number(v_org);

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
