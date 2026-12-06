-- B1: Teknisyen atanmamis (pending) isleri gorebiliyordu ama uzerine alamiyordu
-- ("Bu is size atanmamis" hatasi) - kafa karistirici celiski. Bu urunde is akisi
-- her zaman "yonetici/sistem atar, teknisyen yurutur" (havuzdan kendi is secmiyor).
-- O yuzden pending isleri teknisyenin hic gormemesi dogru cozum.
drop policy if exists wo_read on public.work_orders;
create policy wo_read on public.work_orders for select to authenticated
  using (
    organization_id = public.current_org_id()
    and (public.is_manager() or assigned_technician_id = public.current_technician_id())
  );
