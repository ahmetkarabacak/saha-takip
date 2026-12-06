-- Malzeme katalogu
create table public.materials (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  code text not null,
  name text not null,
  category text,                 -- kumanda_karti | buton | halat | fren | kapi | motor | sensor | sarf | diger
  brand text,
  unit text not null default 'adet',
  barcode text,
  cost_price numeric(12,2) not null default 0,
  sale_price numeric(12,2) not null default 0,
  tax_rate numeric(5,2) not null default 20,
  min_stock numeric(12,2) not null default 0,
  is_serialized boolean not null default false,
  photo_url text,
  notes text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (organization_id, code)
);
create index idx_materials_org on public.materials(organization_id);
create unique index idx_materials_barcode on public.materials(organization_id, barcode) where barcode is not null;
create index idx_materials_name on public.materials using gin(name extensions.gin_trgm_ops);
create trigger trg_materials_updated before update on public.materials
  for each row execute function public.set_updated_at();

-- Stok lokasyonlari: depo veya teknisyen araci
create table public.stock_locations (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  name text not null,
  type public.stock_location_type not null default 'warehouse',
  technician_id uuid references public.technicians(id) on delete cascade,
  address text,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);
create index idx_stockloc_org on public.stock_locations(organization_id);
create unique index idx_stockloc_tech on public.stock_locations(technician_id) where technician_id is not null;

-- Anlik stok
create table public.stock_items (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  location_id uuid not null references public.stock_locations(id) on delete cascade,
  material_id uuid not null references public.materials(id) on delete cascade,
  quantity numeric(12,2) not null default 0,
  min_quantity numeric(12,2) not null default 0,
  updated_at timestamptz not null default now(),
  unique (location_id, material_id)
);
create index idx_stockitems_org on public.stock_items(organization_id);
create index idx_stockitems_mat on public.stock_items(material_id);

-- Stok hareketleri
create table public.stock_movements (
  id bigserial primary key,
  organization_id uuid not null references public.organizations(id) on delete cascade,
  type public.stock_movement_type not null,
  material_id uuid not null references public.materials(id) on delete cascade,
  from_location_id uuid references public.stock_locations(id) on delete set null,
  to_location_id uuid references public.stock_locations(id) on delete set null,
  quantity numeric(12,2) not null,
  unit_cost numeric(12,2),
  work_order_id uuid references public.work_orders(id) on delete set null,
  note text,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);
create index idx_stockmov_org on public.stock_movements(organization_id, created_at desc);
create index idx_stockmov_mat on public.stock_movements(material_id, created_at desc);

-- Is emrinde kullanilan malzemeler
create table public.work_order_materials (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  work_order_id uuid not null references public.work_orders(id) on delete cascade,
  material_id uuid references public.materials(id) on delete set null,
  client_uuid uuid,
  name_snapshot text not null,
  barcode text,
  quantity numeric(12,2) not null default 1,
  unit text not null default 'adet',
  unit_price numeric(12,2) not null default 0,
  tax_rate numeric(5,2) not null default 20,
  total numeric(12,2) generated always as (quantity * unit_price) stored,
  from_location_id uuid references public.stock_locations(id) on delete set null,
  is_warranty boolean not null default false,
  serial_no text,
  old_serial_no text,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  unique (work_order_id, client_uuid)
);
create index idx_wom_wo on public.work_order_materials(work_order_id);

-- Stok guncelleme yardimcisi
create or replace function public.apply_stock_delta(
  p_org uuid, p_location uuid, p_material uuid, p_delta numeric
) returns void language plpgsql security definer set search_path = public as $$
begin
  if p_location is null then return; end if;
  insert into public.stock_items (organization_id, location_id, material_id, quantity)
  values (p_org, p_location, p_material, p_delta)
  on conflict (location_id, material_id)
  do update set quantity = public.stock_items.quantity + p_delta, updated_at = now();
end $$;

-- Is emrine malzeme eklenince araç stogundan dus + hareket kaydi
create or replace function public.wom_after_insert()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.material_id is not null and new.from_location_id is not null then
    perform public.apply_stock_delta(new.organization_id, new.from_location_id, new.material_id, -new.quantity);
    insert into public.stock_movements
      (organization_id, type, material_id, from_location_id, quantity, work_order_id, created_by)
    values
      (new.organization_id, 'consume', new.material_id, new.from_location_id, new.quantity, new.work_order_id, new.created_by);
  end if;

  update public.work_orders w
  set materials_total = (select coalesce(sum(total),0) from public.work_order_materials where work_order_id = new.work_order_id)
  where w.id = new.work_order_id;
  return new;
end $$;

create trigger trg_wom_after_insert after insert on public.work_order_materials
  for each row execute function public.wom_after_insert();

create or replace function public.wom_after_delete()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if old.material_id is not null and old.from_location_id is not null then
    perform public.apply_stock_delta(old.organization_id, old.from_location_id, old.material_id, old.quantity);
  end if;
  update public.work_orders w
  set materials_total = (select coalesce(sum(total),0) from public.work_order_materials where work_order_id = old.work_order_id)
  where w.id = old.work_order_id;
  return old;
end $$;

create trigger trg_wom_after_delete after delete on public.work_order_materials
  for each row execute function public.wom_after_delete();
