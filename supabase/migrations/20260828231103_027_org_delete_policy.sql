-- Platform admini gerektiginde firma kaydini tamamen silebilsin (nadiren; normal
-- akis "iptal et" / subscription_status='cancelled' olmalidir, bu sadece acil durum).
create policy org_platform_delete on public.organizations for delete to authenticated
  using (public.is_platform_admin());
