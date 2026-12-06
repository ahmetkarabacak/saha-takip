-- Push gonderimi basarisiz olan (404/410) gecersiz abonelikleri temizler.
-- Yonetici baska bir teknisyenin push_subscriptions satirini silemedigi icin
-- (RLS: push_sub_self_all yalnizca profile_id = auth.uid()) bu fonksiyon gerekiyor.
create or replace function public.cleanup_push_subscription(p_endpoint text)
returns void language sql security definer set search_path = public as $$
  delete from public.push_subscriptions
  where endpoint = p_endpoint and organization_id = public.current_org_id() and public.is_manager();
$$;
revoke all on function public.cleanup_push_subscription(text) from public, anon;
grant execute on function public.cleanup_push_subscription(text) to authenticated;
