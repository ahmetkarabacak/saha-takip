-- RETURNS TABLE(id uuid, ...) disaridaki OUT parametresiyle ic sorgudaki duz "id"
-- referansi cakisiyordu (PL/pgSQL adlandirma alani birlesiyor). Tum ic sorgularda
-- sutunlar tam nitelikli aliaslarla seciliyor.
create or replace function public.platform_organizations()
returns table (
  id uuid, name text, slug text, phone text, email text,
  subscription_status text, trial_ends_at timestamptz, created_at timestamptz,
  base_price_monthly numeric, included_technicians int, price_per_extra_technician numeric,
  active_technicians int, active_users int, monthly_fee numeric,
  owner_name text, owner_email text, owner_registered boolean,
  total_work_orders bigint, last_activity timestamptz
) language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_platform_admin() then
    raise exception 'Bu islem icin yetkiniz yok' using errcode = '42501';
  end if;

  return query
  select
    o.id, o.name, o.slug, o.phone, o.email,
    o.subscription_status, o.trial_ends_at, o.created_at,
    o.base_price_monthly, o.included_technicians, o.price_per_extra_technician,
    coalesce(tc.cnt, 0)::int as active_technicians,
    coalesce(uc.cnt, 0)::int as active_users,
    o.base_price_monthly + greatest(0, coalesce(tc.cnt,0) - o.included_technicians) * o.price_per_extra_technician as monthly_fee,
    coalesce(owner.owner_full_name, pend.pend_full_name) as owner_name,
    coalesce(owner.owner_email_v, pend.pend_email_v) as owner_email,
    (owner.owner_id is not null) as owner_registered,
    coalesce(wc.cnt, 0) as total_work_orders,
    lastseen.at as last_activity
  from public.organizations o
  left join lateral (
    select count(*) as cnt from public.technicians t where t.organization_id = o.id and t.is_active
  ) tc on true
  left join lateral (
    select count(*) as cnt from public.profiles p where p.organization_id = o.id and p.is_active
  ) uc on true
  left join lateral (
    select count(*) as cnt from public.work_orders w where w.organization_id = o.id
  ) wc on true
  left join lateral (
    select max(p.last_seen_at) as at from public.profiles p where p.organization_id = o.id
  ) lastseen on true
  left join lateral (
    select p.id as owner_id, p.full_name as owner_full_name, p.email as owner_email_v
    from public.profiles p
    where p.organization_id = o.id and p.role = 'owner' and p.is_active
    order by p.created_at limit 1
  ) owner on true
  left join lateral (
    select i.full_name as pend_full_name, i.email as pend_email_v
    from public.invitations i
    where i.organization_id = o.id and i.role = 'owner' and i.used_at is null and i.revoked_at is null
    order by i.created_at desc limit 1
  ) pend on true
  order by o.created_at desc;
end $$;

grant execute on function public.platform_organizations() to authenticated;
