-- Musteriler (site yonetimi, isletmeci, muteahhit)
create table public.customers (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  code text,
  name text not null,
  customer_type text not null default 'building_management', -- building_management | company | contractor | individual | public
  tax_office text,
  tax_number text,
  phone text,
  email text,
  address text,
  city text,
  district text,
  contact_name text,
  contact_phone text,
  notes text,
  risk_note text,
  payment_term_days int not null default 30,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (organization_id, code)
);
create index idx_customers_org on public.customers(organization_id);
create index idx_customers_name on public.customers using gin(name extensions.gin_trgm_ops);
create trigger trg_customers_updated before update on public.customers
  for each row execute function public.set_updated_at();

-- Binalar / lokasyonlar
create table public.sites (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  customer_id uuid not null references public.customers(id) on delete cascade,
  name text not null,
  address text not null,
  city text,
  district text,
  postal_code text,
  location extensions.geography(Point,4326),
  building_type text, -- residential | office | hospital | hotel | factory | mall | public
  floor_count int,
  entrance_code text,          -- bina giris/kapi kodu
  key_note text,               -- anahtar / kapici bilgisi
  parking_note text,
  access_note text,
  contact_name text,
  contact_phone text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index idx_sites_org on public.sites(organization_id);
create index idx_sites_customer on public.sites(customer_id);
create index idx_sites_geo on public.sites using gist(location);
create trigger trg_sites_updated before update on public.sites
  for each row execute function public.set_updated_at();

-- Asansorler (varlik / ekipman)
create table public.elevators (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  site_id uuid not null references public.sites(id) on delete cascade,
  code text not null,                    -- bina ici tanim: A Blok 1 No'lu
  registration_no text,                  -- Asansor kayit no (belediye/TSE)
  serial_no text,
  brand text,
  model text,
  elevator_type public.elevator_type not null default 'passenger',
  drive_type public.drive_type not null default 'traction_gearless',
  control_panel_brand text,              -- Arkel, Kone, Otis, Merih...
  door_brand text,
  capacity_kg int,
  person_capacity int,
  stops int,                             -- durak sayisi
  floors int,
  speed_mps numeric(4,2),
  has_machine_room boolean not null default true,
  installation_date date,
  warranty_end_date date,
  last_maintenance_at timestamptz,
  next_maintenance_due date,
  maintenance_interval_days int not null default 30,   -- mevzuat: aylik bakim
  last_inspection_at date,
  next_inspection_due date,
  inspection_label public.inspection_label not null default 'none',
  inspection_body text,                  -- A tipi muayene kurulusu
  qr_token text unique default encode(extensions.gen_random_bytes(9),'hex'),
  photo_url text,
  notes text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (site_id, code)
);
create index idx_elevators_org on public.elevators(organization_id);
create index idx_elevators_site on public.elevators(site_id);
create index idx_elevators_due on public.elevators(organization_id, next_maintenance_due) where is_active;
create index idx_elevators_label on public.elevators(organization_id, inspection_label);
create trigger trg_elevators_updated before update on public.elevators
  for each row execute function public.set_updated_at();

-- Bakim sozlesmeleri
create table public.contracts (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  customer_id uuid not null references public.customers(id) on delete cascade,
  site_id uuid references public.sites(id) on delete cascade,
  contract_no text,
  contract_type public.contract_type not null default 'basic_maintenance',
  start_date date not null,
  end_date date,
  monthly_fee numeric(12,2) not null default 0,
  currency text not null default 'TRY',
  visits_per_month int not null default 1,
  response_time_minutes int not null default 120,          -- normal ariza SLA
  entrapment_response_minutes int not null default 30,     -- mahsur kalma SLA
  includes_parts boolean not null default false,
  auto_renew boolean not null default true,
  is_active boolean not null default true,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index idx_contracts_org on public.contracts(organization_id);
create index idx_contracts_customer on public.contracts(customer_id);
create trigger trg_contracts_updated before update on public.contracts
  for each row execute function public.set_updated_at();
