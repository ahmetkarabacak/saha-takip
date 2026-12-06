-- PLATFORM YONETICISI: yazilimi satan taraf, hicbir firmaya ait degil.
-- Mevcut roller (owner/admin/...) hep bir firma icindeydi; platform admini
-- bunun disinda, tum firmalari gorebilen ayri bir katman.

create table public.platform_admins (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  created_at timestamptz not null default now()
);

alter table public.platform_admins enable row level security;

create or replace function public.is_platform_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.platform_admins where id = auth.uid());
$$;

grant execute on function public.is_platform_admin() to authenticated;

create policy platform_admins_self on public.platform_admins for select to authenticated
  using (id = auth.uid() or public.is_platform_admin());

-- ORGANIZASYONLAR: platform admini firma acabilsin, tumunu listeleyebilsin
create policy org_platform_select on public.organizations for select to authenticated
  using (public.is_platform_admin());
create policy org_platform_insert on public.organizations for insert to authenticated
  with check (public.is_platform_admin());
create policy org_platform_update on public.organizations for update to authenticated
  using (public.is_platform_admin());

-- ABONELIK ZORUNLULUGU: askiya alinan veya deneme suresi biten firmanin
-- calisanlari hicbir veriye erisemez. Ayni yardimci fonksiyonlar RLS'in
-- tamaminin temeli oldugu icin kontrol buraya ekleniyor (is_active deseniyle ayni).

create or replace function public.current_org_id()
returns uuid language sql stable security definer set search_path = public as $$
  select p.organization_id
  from public.profiles p
  join public.organizations o on o.id = p.organization_id
  where p.id = auth.uid() and p.is_active
    and o.subscription_status in ('trial','active')
    and (o.subscription_status <> 'trial' or o.trial_ends_at > now());
$$;

create or replace function public.current_role()
returns public.user_role language sql stable security definer set search_path = public as $$
  select p.role
  from public.profiles p
  join public.organizations o on o.id = p.organization_id
  where p.id = auth.uid() and p.is_active
    and o.subscription_status in ('trial','active')
    and (o.subscription_status <> 'trial' or o.trial_ends_at > now());
$$;

create or replace function public.is_manager()
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce((
    select p.role in ('owner','admin','dispatcher','accountant')
    from public.profiles p
    join public.organizations o on o.id = p.organization_id
    where p.id = auth.uid() and p.is_active
      and o.subscription_status in ('trial','active')
      and (o.subscription_status <> 'trial' or o.trial_ends_at > now())
  ), false);
$$;

create or replace function public.current_technician_id()
returns uuid language sql stable security definer set search_path = public as $$
  select t.id
  from public.technicians t
  join public.profiles p on p.id = t.profile_id
  join public.organizations o on o.id = p.organization_id
  where t.profile_id = auth.uid() and t.is_active and p.is_active
    and o.subscription_status in ('trial','active')
    and (o.subscription_status <> 'trial' or o.trial_ends_at > now());
$$;
