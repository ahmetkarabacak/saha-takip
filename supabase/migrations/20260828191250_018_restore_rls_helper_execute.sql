-- Bu yardimci fonksiyonlar RLS politikalarinin icinden cagriliyor;
-- authenticated rolu bunlari yurutebilmeli. Yalnizca cagiranin kendi
-- bilgisini dondururler, baska veri sizdirmazlar.
grant execute on function public.current_org_id() to authenticated;
grant execute on function public.current_role() to authenticated;
grant execute on function public.current_technician_id() to authenticated;
grant execute on function public.is_manager() to authenticated;

-- Politika icinden cagrilmiyorlar, disariya kapali kalsin
revoke execute on function public.assert_wo_access(uuid, boolean) from authenticated;
revoke execute on function public.apply_stock_delta(uuid, uuid, uuid, numeric) from authenticated;
revoke execute on function public.next_wo_number(uuid) from authenticated;
