-- Is emri numarasi sayaci
create table public.wo_counters (
  organization_id uuid not null references public.organizations(id) on delete cascade,
  year int not null,
  last_seq int not null default 0,
  primary key (organization_id, year)
);

create or replace function public.next_wo_number(p_org uuid)
returns text language plpgsql security definer set search_path = public as $$
declare
  v_year int := extract(year from (now() at time zone 'Europe/Istanbul'));
  v_seq int;
begin
  insert into public.wo_counters (organization_id, year, last_seq)
  values (p_org, v_year, 1)
  on conflict (organization_id, year)
  do update set last_seq = public.wo_counters.last_seq + 1
  returning last_seq into v_seq;
  return 'IS-' || v_year || '-' || lpad(v_seq::text, 5, '0');
end $$;

-- IS EMIRLERI
create table public.work_orders (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  wo_number text,
  client_uuid uuid,                     -- offline idempotency anahtari
  type public.work_order_type not null default 'breakdown',
  status public.work_order_status not null default 'pending',
  priority public.work_order_priority not null default 'normal',

  customer_id uuid references public.customers(id) on delete set null,
  site_id uuid references public.sites(id) on delete set null,
  elevator_id uuid references public.elevators(id) on delete set null,
  contract_id uuid references public.contracts(id) on delete set null,

  title text not null,
  description text,
  fault_code text,
  source text not null default 'panel',   -- panel | phone | whatsapp | qr | auto_maintenance | customer_portal
  reported_by_name text,
  reported_by_phone text,

  -- Mahsur kalma
  is_entrapment boolean not null default false,
  entrapment_person_count int,
  entrapment_released_at timestamptz,

  assigned_technician_id uuid references public.technicians(id) on delete set null,
  assigned_at timestamptz,
  assigned_by uuid references public.profiles(id) on delete set null,
  assignment_method text,                 -- auto | manual | self
  assignment_reason text,                 -- otomatik atama gerekcesi (mesafe/yetkinlik)

  scheduled_start timestamptz,
  scheduled_end timestamptz,
  sla_due_at timestamptz,
  sla_breached boolean not null default false,

  accepted_at timestamptz,
  en_route_at timestamptz,
  arrived_at timestamptz,
  started_at timestamptz,
  paused_minutes int not null default 0,
  completed_at timestamptz,
  cancelled_at timestamptz,
  cancel_reason text,

  duration_minutes int,
  travel_minutes int,
  travel_distance_km numeric(8,2),

  arrival_location extensions.geography(Point,4326),
  arrival_distance_m numeric(10,2),      -- binaya uzaklik (konum dogrulama)

  diagnosis text,
  work_done text,
  root_cause text,
  recommendation text,
  needs_followup boolean not null default false,
  followup_note text,
  checklist jsonb not null default '[]'::jsonb,

  customer_signature_path text,
  customer_signature_name text,
  customer_signature_title text,
  signed_at timestamptz,

  is_billable boolean not null default true,
  labor_minutes int,
  labor_rate numeric(10,2) not null default 0,
  labor_total numeric(12,2) not null default 0,
  materials_total numeric(12,2) not null default 0,
  discount numeric(12,2) not null default 0,
  tax_rate numeric(5,2) not null default 20,
  total_amount numeric(12,2) not null default 0,
  invoice_id uuid,

  customer_rating int check (customer_rating between 1 and 5),
  customer_feedback text,

  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (organization_id, client_uuid),
  unique (organization_id, wo_number)
);
create index idx_wo_org_status on public.work_orders(organization_id, status);
create index idx_wo_tech on public.work_orders(assigned_technician_id, status);
create index idx_wo_site on public.work_orders(site_id);
create index idx_wo_elevator on public.work_orders(elevator_id, created_at desc);
create index idx_wo_customer on public.work_orders(customer_id, created_at desc);
create index idx_wo_created on public.work_orders(organization_id, created_at desc);
create index idx_wo_sla on public.work_orders(organization_id, sla_due_at) where status not in ('completed','invoiced','cancelled');
create trigger trg_wo_updated before update on public.work_orders
  for each row execute function public.set_updated_at();

alter table public.technician_locations
  add constraint fk_techloc_wo foreign key (work_order_id)
  references public.work_orders(id) on delete set null;

-- IS EMRI OLAY GUNLUGU
create table public.work_order_events (
  id bigserial primary key,
  organization_id uuid not null references public.organizations(id) on delete cascade,
  work_order_id uuid not null references public.work_orders(id) on delete cascade,
  event_type text not null,             -- created | assigned | status_change | note | photo | material | signature | sms | reopened
  from_status public.work_order_status,
  to_status public.work_order_status,
  actor_id uuid references public.profiles(id) on delete set null,
  actor_name text,
  note text,
  location extensions.geography(Point,4326),
  meta jsonb not null default '{}'::jsonb,
  occurred_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);
create index idx_woe_wo on public.work_order_events(work_order_id, occurred_at desc);
create index idx_woe_org on public.work_order_events(organization_id, occurred_at desc);

-- FOTOGRAFLAR
create table public.work_order_photos (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  work_order_id uuid not null references public.work_orders(id) on delete cascade,
  client_uuid uuid,
  storage_path text not null,
  kind text not null default 'during',   -- before | during | after | part | fault | document
  caption text,
  taken_at timestamptz,
  location extensions.geography(Point,4326),
  file_size int,
  uploaded_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  unique (work_order_id, client_uuid)
);
create index idx_wop_wo on public.work_order_photos(work_order_id);

-- IS EMRI NUMARASI + SLA otomatigi
create or replace function public.wo_before_insert()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_minutes int;
begin
  if new.wo_number is null then
    new.wo_number := public.next_wo_number(new.organization_id);
  end if;

  if new.type = 'entrapment' then
    new.is_entrapment := true;
    new.priority := 'critical';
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
    -- Sozlesme varsa sozlesme SLA'si onceliklidir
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

create trigger trg_wo_before_insert before insert on public.work_orders
  for each row execute function public.wo_before_insert();

-- Durum degisimlerini otomatik logla + zaman damgalarini doldur
create or replace function public.wo_after_update()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.status is distinct from old.status then
    insert into public.work_order_events
      (organization_id, work_order_id, event_type, from_status, to_status, actor_id, occurred_at)
    values
      (new.organization_id, new.id, 'status_change', old.status, new.status, auth.uid(), now());
  end if;
  return new;
end $$;

create trigger trg_wo_after_update after update on public.work_orders
  for each row execute function public.wo_after_update();
