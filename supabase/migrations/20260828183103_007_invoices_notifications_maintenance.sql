-- FATURA TASLAKLARI
create table public.invoices (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  invoice_no text,
  customer_id uuid not null references public.customers(id) on delete restrict,
  work_order_id uuid references public.work_orders(id) on delete set null,
  status public.invoice_status not null default 'draft',
  issue_date date not null default current_date,
  due_date date,
  subtotal numeric(12,2) not null default 0,
  discount numeric(12,2) not null default 0,
  tax_total numeric(12,2) not null default 0,
  total numeric(12,2) not null default 0,
  currency text not null default 'TRY',
  notes text,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (organization_id, invoice_no)
);
create index idx_invoices_org on public.invoices(organization_id, issue_date desc);
create index idx_invoices_customer on public.invoices(customer_id);
create trigger trg_invoices_updated before update on public.invoices
  for each row execute function public.set_updated_at();

alter table public.work_orders
  add constraint fk_wo_invoice foreign key (invoice_id) references public.invoices(id) on delete set null;

create table public.invoice_lines (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  invoice_id uuid not null references public.invoices(id) on delete cascade,
  description text not null,
  quantity numeric(12,2) not null default 1,
  unit text not null default 'adet',
  unit_price numeric(12,2) not null default 0,
  tax_rate numeric(5,2) not null default 20,
  line_total numeric(12,2) generated always as (quantity * unit_price) stored,
  sort_order int not null default 0
);
create index idx_invlines_inv on public.invoice_lines(invoice_id);

-- BILDIRIM KUYRUGU (SMS / WhatsApp / E-posta)
create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  channel public.notification_channel not null default 'sms',
  status public.notification_status not null default 'queued',
  recipient text not null,
  recipient_name text,
  template text,
  body text not null,
  media_url text,
  work_order_id uuid references public.work_orders(id) on delete cascade,
  customer_id uuid references public.customers(id) on delete set null,
  provider text,
  provider_message_id text,
  error text,
  attempts int not null default 0,
  scheduled_at timestamptz not null default now(),
  sent_at timestamptz,
  created_at timestamptz not null default now()
);
create index idx_notif_pending on public.notifications(status, scheduled_at) where status = 'queued';
create index idx_notif_org on public.notifications(organization_id, created_at desc);
create index idx_notif_wo on public.notifications(work_order_id);

-- BAKIM PLANI (periyodik ziyaretler)
create table public.maintenance_plans (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  elevator_id uuid not null references public.elevators(id) on delete cascade,
  contract_id uuid references public.contracts(id) on delete set null,
  interval_days int not null default 30,
  preferred_technician_id uuid references public.technicians(id) on delete set null,
  next_due_date date not null,
  last_generated_at timestamptz,
  checklist_template jsonb not null default '[]'::jsonb,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (elevator_id)
);
create index idx_mp_due on public.maintenance_plans(organization_id, next_due_date) where is_active;
create trigger trg_mp_updated before update on public.maintenance_plans
  for each row execute function public.set_updated_at();

-- Vadesi gelen bakimlar icin otomatik is emri uret
create or replace function public.generate_due_maintenance_orders(p_org uuid default null, p_days_ahead int default 3)
returns int language plpgsql security definer set search_path = public, extensions as $$
declare
  r record;
  v_count int := 0;
  v_wo uuid;
begin
  for r in
    select mp.*, e.site_id, e.code as elevator_code, s.customer_id, s.name as site_name
    from public.maintenance_plans mp
    join public.elevators e on e.id = mp.elevator_id and e.is_active
    join public.sites s on s.id = e.site_id
    where mp.is_active
      and (p_org is null or mp.organization_id = p_org)
      and mp.next_due_date <= current_date + p_days_ahead
      and not exists (
        select 1 from public.work_orders w
        where w.elevator_id = mp.elevator_id
          and w.type = 'maintenance'
          and w.status not in ('completed','invoiced','cancelled')
      )
  loop
    insert into public.work_orders (
      organization_id, type, status, priority, customer_id, site_id, elevator_id, contract_id,
      title, description, source, scheduled_start, assigned_technician_id,
      checklist, assignment_method
    ) values (
      r.organization_id, 'maintenance',
      case when r.preferred_technician_id is null then 'pending' else 'assigned' end,
      'normal', r.customer_id, r.site_id, r.elevator_id, r.contract_id,
      'Periyodik Bakim - ' || r.site_name || ' / ' || r.elevator_code,
      'Mevzuat geregi aylik periyodik bakim.',
      'auto_maintenance',
      r.next_due_date::timestamptz + time '09:00',
      r.preferred_technician_id,
      r.checklist_template,
      case when r.preferred_technician_id is null then null else 'auto' end
    ) returning id into v_wo;

    update public.maintenance_plans
    set last_generated_at = now(),
        next_due_date = greatest(current_date, next_due_date) + (interval_days || ' days')::interval
    where id = r.id;

    v_count := v_count + 1;
  end loop;
  return v_count;
end $$;
