create table public.technicians (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  profile_id uuid unique references public.profiles(id) on delete cascade,
  employee_code text,
  full_name text not null,
  phone text,
  status public.technician_status not null default 'offline',
  skills text[] not null default '{}',
  brands text[] not null default '{}',
  certifications jsonb not null default '[]'::jsonb,
  vehicle_plate text,
  home_base extensions.geography(Point,4326),
  home_base_address text,
  work_start time not null default '08:30',
  work_end time not null default '18:00',
  is_on_call boolean not null default false,
  max_daily_jobs int not null default 8,
  current_location extensions.geography(Point,4326),
  current_accuracy numeric(6,2),
  current_speed numeric(6,2),
  current_heading numeric(6,2),
  battery_level int,
  last_location_at timestamptz,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (organization_id, employee_code)
);
create index idx_tech_org on public.technicians(organization_id);
create index idx_tech_status on public.technicians(organization_id, status) where is_active;
create index idx_tech_location on public.technicians using gist(current_location);
create index idx_tech_skills on public.technicians using gin(skills);
create index idx_tech_brands on public.technicians using gin(brands);
create trigger trg_tech_updated before update on public.technicians
  for each row execute function public.set_updated_at();

create table public.technician_locations (
  id bigserial primary key,
  organization_id uuid not null references public.organizations(id) on delete cascade,
  technician_id uuid not null references public.technicians(id) on delete cascade,
  work_order_id uuid,
  location extensions.geography(Point,4326) not null,
  accuracy numeric(6,2),
  speed numeric(6,2),
  heading numeric(6,2),
  battery_level int,
  recorded_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);
create index idx_techloc_tech_time on public.technician_locations(technician_id, recorded_at desc);
create index idx_techloc_org_time on public.technician_locations(organization_id, recorded_at desc);
create index idx_techloc_geo on public.technician_locations using gist(location);

create or replace function public.update_technician_location(
  p_technician_id uuid,
  p_lat double precision,
  p_lng double precision,
  p_accuracy numeric default null,
  p_speed numeric default null,
  p_heading numeric default null,
  p_battery int default null,
  p_work_order_id uuid default null,
  p_recorded_at timestamptz default now()
) returns void language plpgsql security definer set search_path = public, extensions as $$
declare
  v_org uuid;
  v_point extensions.geography(Point,4326);
begin
  select organization_id into v_org from public.technicians where id = p_technician_id;
  if v_org is null then
    raise exception 'Teknisyen bulunamadi: %', p_technician_id;
  end if;

  v_point := st_setsrid(st_makepoint(p_lng, p_lat), 4326)::extensions.geography;

  insert into public.technician_locations
    (organization_id, technician_id, work_order_id, location, accuracy, speed, heading, battery_level, recorded_at)
  values
    (v_org, p_technician_id, p_work_order_id, v_point, p_accuracy, p_speed, p_heading, p_battery, p_recorded_at);

  update public.technicians
  set current_location = v_point,
      current_accuracy = p_accuracy,
      current_speed = p_speed,
      current_heading = p_heading,
      battery_level = coalesce(p_battery, battery_level),
      last_location_at = p_recorded_at
  where id = p_technician_id
    and (last_location_at is null or last_location_at <= p_recorded_at);
end $$;
