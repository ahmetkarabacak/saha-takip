-- PUSH ABONELIKLERI: teknisyenin telefonu kilitliyken de "yeni is" bildirimi alsin.
create table public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  profile_id uuid not null references public.profiles(id) on delete cascade,
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  user_agent text,
  created_at timestamptz not null default now(),
  last_used_at timestamptz
);
create index idx_push_sub_profile on public.push_subscriptions(profile_id);
create index idx_push_sub_org on public.push_subscriptions(organization_id);

alter table public.push_subscriptions enable row level security;

-- Herkes kendi aboneligini ekleyip silebilir; yoneticiler firma icindekileri gorebilir
create policy push_sub_self_all on public.push_subscriptions for all to authenticated
  using (profile_id = auth.uid())
  with check (profile_id = auth.uid() and organization_id = public.current_org_id());

create policy push_sub_manager_read on public.push_subscriptions for select to authenticated
  using (organization_id = public.current_org_id() and public.is_manager());

-- Bir is emri teknisyene atandiginda gonderilecek bildirimin icerigini hazirlayan yardimci.
-- Gercek gonderim Next.js sunucu tarafinda (web-push) yapilir; bu fonksiyon yalnizca
-- o teknisyenin push aboneliklerini + is ozetini dondurur.
create or replace function public.get_push_targets(p_work_order_id uuid)
returns table (subscription_id uuid, endpoint text, p256dh text, auth text, title text, body text, url text)
language plpgsql stable security definer set search_path = public as $$
declare
  v_org uuid := public.current_org_id();
  v_wo record;
begin
  if v_org is null or not public.is_manager() then
    raise exception 'Bu islem icin yetkiniz yok' using errcode = '42501';
  end if;

  select w.wo_number, w.title, w.priority, w.is_entrapment, w.assigned_technician_id, s.name as site_name
  into v_wo
  from public.work_orders w
  left join public.sites s on s.id = w.site_id
  where w.id = p_work_order_id and w.organization_id = v_org;

  if v_wo is null or v_wo.assigned_technician_id is null then return; end if;

  return query
  select
    ps.id, ps.endpoint, ps.p256dh, ps.auth,
    case when v_wo.is_entrapment then '🚨 Mahsur Kalma - Acil'
         when v_wo.priority = 'critical' then '🔴 Kritik İş Atandı'
         else '📋 Yeni İş Atandı' end,
    coalesce(v_wo.site_name || ' — ' || v_wo.title, v_wo.title),
    '/t/is/' || p_work_order_id::text
  from public.push_subscriptions ps
  join public.technicians t on t.id = v_wo.assigned_technician_id
  where ps.profile_id = t.profile_id;
end $$;

revoke all on function public.get_push_targets(uuid) from public, anon;
grant execute on function public.get_push_targets(uuid) to authenticated;
