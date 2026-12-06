-- Ortak: updated_at tetikleyicisi
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

-- Firmalar (multi-tenant kok tablo)
create table public.organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text unique not null,
  tax_number text,
  phone text,
  email text,
  address text,
  logo_url text,
  timezone text not null default 'Europe/Istanbul',
  -- Fiyatlandirma: 0-5 teknisyen 2500 TL/ay, ilave teknisyen 400 TL/ay
  plan text not null default 'standard',
  base_price_monthly numeric(10,2) not null default 2500,
  included_technicians int not null default 5,
  price_per_extra_technician numeric(10,2) not null default 400,
  subscription_status text not null default 'trial',
  trial_ends_at timestamptz default (now() + interval '14 days'),
  settings jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger trg_org_updated before update on public.organizations
  for each row execute function public.set_updated_at();

-- Kullanicilar (auth.users uzantisi)
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  organization_id uuid references public.organizations(id) on delete cascade,
  full_name text not null default '',
  email text,
  phone text,
  role public.user_role not null default 'technician',
  avatar_url text,
  is_active boolean not null default true,
  last_seen_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index idx_profiles_org on public.profiles(organization_id);
create trigger trg_profiles_updated before update on public.profiles
  for each row execute function public.set_updated_at();

-- Yeni auth kullanicisi -> profil
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, full_name, phone, organization_id, role)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'full_name', ''),
    new.raw_user_meta_data->>'phone',
    (new.raw_user_meta_data->>'organization_id')::uuid,
    coalesce((new.raw_user_meta_data->>'role')::public.user_role, 'technician')
  )
  on conflict (id) do nothing;
  return new;
end $$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- RLS yardimcilari (recursive politika sorununu onlemek icin SECURITY DEFINER)
create or replace function public.current_org_id()
returns uuid language sql stable security definer set search_path = public as $$
  select organization_id from public.profiles where id = auth.uid();
$$;

create or replace function public.current_role()
returns public.user_role language sql stable security definer set search_path = public as $$
  select role from public.profiles where id = auth.uid();
$$;

create or replace function public.is_manager()
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce((select role from public.profiles where id = auth.uid())
    in ('owner','admin','dispatcher','accountant'), false);
$$;
