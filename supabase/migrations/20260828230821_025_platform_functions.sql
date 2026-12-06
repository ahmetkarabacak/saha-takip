-- Firma adindan URL-dostu slug uretir, cakisirsa sayi ekler
create or replace function public.slugify_org_name(p_name text)
returns text language plpgsql stable as $$
declare
  v_base text;
  v_slug text;
  v_n int := 1;
begin
  v_base := lower(trim(p_name));
  v_base := translate(v_base, 'çğıöşüÇĞİÖŞÜ', 'cgiosuCGIOSU');
  v_base := regexp_replace(v_base, '[^a-z0-9]+', '-', 'g');
  v_base := trim(both '-' from v_base);
  if v_base = '' then v_base := 'firma'; end if;

  v_slug := v_base;
  while exists (select 1 from public.organizations where slug = v_slug) loop
    v_n := v_n + 1;
    v_slug := v_base || '-' || v_n;
  end loop;
  return v_slug;
end $$;

-- YENI FIRMA + ILK YONETICI DAVETI (tek islemde)
create or replace function public.platform_create_organization(
  p_name text,
  p_owner_name text,
  p_owner_email text default null,
  p_owner_phone text default null,
  p_tax_number text default null,
  p_phone text default null,
  p_email text default null,
  p_address text default null
) returns table (organization_id uuid, slug text, invitation_code text, expires_at timestamptz)
language plpgsql security definer set search_path = public as $$
declare
  v_org uuid;
  v_slug text;
  v_inv public.invitations;
begin
  if not public.is_platform_admin() then
    raise exception 'Bu islem icin yetkiniz yok' using errcode = '42501';
  end if;
  if coalesce(trim(p_name), '') = '' then raise exception 'Firma adi zorunludur'; end if;
  if coalesce(trim(p_owner_name), '') = '' then raise exception 'Yetkili adi zorunludur'; end if;

  v_slug := public.slugify_org_name(p_name);

  insert into public.organizations (name, slug, tax_number, phone, email, address)
  values (trim(p_name), v_slug, nullif(trim(coalesce(p_tax_number,'')),''),
          nullif(trim(coalesce(p_phone,'')),''), nullif(trim(coalesce(p_email,'')),''),
          nullif(trim(coalesce(p_address,'')),''))
  returning id into v_org;

  insert into public.invitations (organization_id, email, role, full_name, phone, created_by)
  values (v_org, nullif(trim(coalesce(p_owner_email,'')),''), 'owner', trim(p_owner_name),
          nullif(trim(coalesce(p_owner_phone,'')),''), auth.uid())
  returning * into v_inv;

  return query select v_org, v_slug, v_inv.code, v_inv.expires_at;
end $$;

-- Firma sahibi kaydini hic tamamlamadiysa (linki kaybettiyse) yeni davet uretir
create or replace function public.platform_resend_owner_invite(p_org_id uuid)
returns table (invitation_code text, expires_at timestamptz)
language plpgsql security definer set search_path = public as $$
declare
  v_owner_name text;
  v_inv public.invitations;
begin
  if not public.is_platform_admin() then
    raise exception 'Bu islem icin yetkiniz yok' using errcode = '42501';
  end if;

  select coalesce(full_name, 'Firma Yetkilisi') into v_owner_name
  from public.invitations
  where organization_id = p_org_id and role = 'owner'
  order by created_at desc limit 1;

  update public.invitations set revoked_at = now()
  where organization_id = p_org_id and role = 'owner' and used_at is null and revoked_at is null;

  insert into public.invitations (organization_id, role, full_name, created_by)
  values (p_org_id, 'owner', coalesce(v_owner_name, 'Firma Yetkilisi'), auth.uid())
  returning * into v_inv;

  return query select v_inv.code, v_inv.expires_at;
end $$;

-- FIRMA LISTESI (agregasyon; PII sayilmayan sayilar disinda musteri/is verisine dokunmaz)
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
    coalesce(owner.full_name, pend.full_name) as owner_name,
    coalesce(owner.email, pend.email) as owner_email,
    (owner.id is not null) as owner_registered,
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
    select id, full_name, email from public.profiles p
    where p.organization_id = o.id and p.role = 'owner' and p.is_active
    order by p.created_at limit 1
  ) owner on true
  left join lateral (
    select full_name, email from public.invitations i
    where i.organization_id = o.id and i.role = 'owner' and i.used_at is null and i.revoked_at is null
    order by i.created_at desc limit 1
  ) pend on true
  order by o.created_at desc;
end $$;

-- PLATFORM OZETI
create or replace function public.platform_stats()
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare v_res jsonb;
begin
  if not public.is_platform_admin() then
    raise exception 'Bu islem icin yetkiniz yok' using errcode = '42501';
  end if;

  select jsonb_build_object(
    'total_orgs', (select count(*) from public.organizations),
    'active_orgs', (select count(*) from public.organizations where subscription_status = 'active'),
    'trial_orgs', (select count(*) from public.organizations where subscription_status = 'trial'),
    'suspended_orgs', (select count(*) from public.organizations where subscription_status = 'suspended'),
    'trial_expiring_7d', (select count(*) from public.organizations
      where subscription_status = 'trial' and trial_ends_at between now() and now() + interval '7 days'),
    'total_technicians', (select count(*) from public.technicians where is_active),
    'mrr', (
      select coalesce(sum(o.base_price_monthly + greatest(0, tc.cnt - o.included_technicians) * o.price_per_extra_technician), 0)
      from public.organizations o
      left join lateral (select count(*) as cnt from public.technicians t where t.organization_id = o.id and t.is_active) tc on true
      where o.subscription_status = 'active'
    )
  ) into v_res;
  return v_res;
end $$;

-- ABONELIK DURUMU DEGISTIR (askiya al / aktif et / iptal et)
create or replace function public.platform_set_subscription(
  p_org_id uuid, p_status text, p_trial_ends_at timestamptz default null
) returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_platform_admin() then
    raise exception 'Bu islem icin yetkiniz yok' using errcode = '42501';
  end if;
  if p_status not in ('trial','active','suspended','cancelled') then
    raise exception 'Gecersiz durum: %', p_status;
  end if;

  update public.organizations
  set subscription_status = p_status,
      trial_ends_at = coalesce(p_trial_ends_at, trial_ends_at)
  where id = p_org_id;
end $$;

-- DENEME SURESINI UZAT
create or replace function public.platform_extend_trial(p_org_id uuid, p_days int)
returns timestamptz language plpgsql security definer set search_path = public as $$
declare v_new timestamptz;
begin
  if not public.is_platform_admin() then
    raise exception 'Bu islem icin yetkiniz yok' using errcode = '42501';
  end if;

  update public.organizations
  set trial_ends_at = greatest(coalesce(trial_ends_at, now()), now()) + (p_days || ' days')::interval,
      subscription_status = case when subscription_status = 'suspended' then 'trial' else subscription_status end
  where id = p_org_id
  returning trial_ends_at into v_new;

  return v_new;
end $$;

-- OZEL FIYAT PLANI (kurumsal anlasma icin)
create or replace function public.platform_update_plan(
  p_org_id uuid, p_base_price_monthly numeric, p_included_technicians int, p_price_per_extra_technician numeric
) returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_platform_admin() then
    raise exception 'Bu islem icin yetkiniz yok' using errcode = '42501';
  end if;
  update public.organizations
  set base_price_monthly = p_base_price_monthly,
      included_technicians = p_included_technicians,
      price_per_extra_technician = p_price_per_extra_technician
  where id = p_org_id;
end $$;

revoke all on function public.platform_create_organization(text,text,text,text,text,text,text,text) from public, anon;
grant execute on function public.platform_create_organization(text,text,text,text,text,text,text,text) to authenticated;
revoke all on function public.platform_resend_owner_invite(uuid) from public, anon;
grant execute on function public.platform_resend_owner_invite(uuid) to authenticated;
revoke all on function public.platform_organizations() from public, anon;
grant execute on function public.platform_organizations() to authenticated;
revoke all on function public.platform_stats() from public, anon;
grant execute on function public.platform_stats() to authenticated;
revoke all on function public.platform_set_subscription(uuid,text,timestamptz) from public, anon;
grant execute on function public.platform_set_subscription(uuid,text,timestamptz) to authenticated;
revoke all on function public.platform_extend_trial(uuid,int) from public, anon;
grant execute on function public.platform_extend_trial(uuid,int) to authenticated;
revoke all on function public.platform_update_plan(uuid,numeric,int,numeric) from public, anon;
grant execute on function public.platform_update_plan(uuid,numeric,int,numeric) to authenticated;
revoke all on function public.slugify_org_name(text) from public, anon, authenticated;
