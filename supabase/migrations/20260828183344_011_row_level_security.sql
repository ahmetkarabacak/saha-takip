create or replace function public.current_technician_id()
returns uuid language sql stable security definer set search_path = public as $$
  select id from public.technicians where profile_id = auth.uid();
$$;

-- RLS'i etkinlestir
alter table public.organizations enable row level security;
alter table public.profiles enable row level security;
alter table public.technicians enable row level security;
alter table public.technician_locations enable row level security;
alter table public.customers enable row level security;
alter table public.sites enable row level security;
alter table public.elevators enable row level security;
alter table public.contracts enable row level security;
alter table public.work_orders enable row level security;
alter table public.work_order_events enable row level security;
alter table public.work_order_photos enable row level security;
alter table public.work_order_materials enable row level security;
alter table public.materials enable row level security;
alter table public.stock_locations enable row level security;
alter table public.stock_items enable row level security;
alter table public.stock_movements enable row level security;
alter table public.invoices enable row level security;
alter table public.invoice_lines enable row level security;
alter table public.notifications enable row level security;
alter table public.maintenance_plans enable row level security;
alter table public.wo_counters enable row level security;

-- ORGANIZASYON
create policy org_select on public.organizations for select to authenticated
  using (id = public.current_org_id());
create policy org_update on public.organizations for update to authenticated
  using (id = public.current_org_id() and public.current_role() in ('owner','admin'));

-- PROFILLER
create policy profiles_select on public.profiles for select to authenticated
  using (id = auth.uid() or organization_id = public.current_org_id());
create policy profiles_update_self on public.profiles for update to authenticated
  using (id = auth.uid());
create policy profiles_manage on public.profiles for all to authenticated
  using (organization_id = public.current_org_id() and public.current_role() in ('owner','admin'))
  with check (organization_id = public.current_org_id() and public.current_role() in ('owner','admin'));

-- ORG BAZLI OKUMA + YONETICI YAZMA (tekrarli desen)
do $$
declare t text;
begin
  foreach t in array array[
    'customers','sites','elevators','contracts','materials',
    'stock_locations','stock_items','stock_movements','maintenance_plans','technicians'
  ] loop
    execute format($f$
      create policy %1$s_read on public.%1$s for select to authenticated
        using (organization_id = public.current_org_id());
    $f$, t);
    execute format($f$
      create policy %1$s_write on public.%1$s for all to authenticated
        using (organization_id = public.current_org_id() and public.is_manager())
        with check (organization_id = public.current_org_id() and public.is_manager());
    $f$, t);
  end loop;
end $$;

-- Teknisyen kendi kaydini guncelleyebilir (durum, konum)
create policy technicians_self_update on public.technicians for update to authenticated
  using (profile_id = auth.uid()) with check (profile_id = auth.uid());

-- KONUM GECMISI
create policy techloc_read on public.technician_locations for select to authenticated
  using (organization_id = public.current_org_id());
create policy techloc_insert on public.technician_locations for insert to authenticated
  with check (organization_id = public.current_org_id());

-- IS EMIRLERI
create policy wo_read on public.work_orders for select to authenticated
  using (
    organization_id = public.current_org_id()
    and (
      public.is_manager()
      or assigned_technician_id = public.current_technician_id()
      or status = 'pending'
    )
  );
create policy wo_manager_write on public.work_orders for all to authenticated
  using (organization_id = public.current_org_id() and public.is_manager())
  with check (organization_id = public.current_org_id() and public.is_manager());
create policy wo_tech_update on public.work_orders for update to authenticated
  using (organization_id = public.current_org_id() and assigned_technician_id = public.current_technician_id())
  with check (organization_id = public.current_org_id() and assigned_technician_id = public.current_technician_id());

-- IS EMRI ALT KAYITLARI: is emrini gorebiliyorsa erisebilir
do $$
declare t text;
begin
  foreach t in array array['work_order_events','work_order_photos','work_order_materials'] loop
    execute format($f$
      create policy %1$s_read on public.%1$s for select to authenticated
        using (exists (select 1 from public.work_orders w where w.id = %1$s.work_order_id));
    $f$, t);
    execute format($f$
      create policy %1$s_insert on public.%1$s for insert to authenticated
        with check (
          organization_id = public.current_org_id()
          and exists (select 1 from public.work_orders w where w.id = %1$s.work_order_id)
        );
    $f$, t);
    execute format($f$
      create policy %1$s_modify on public.%1$s for all to authenticated
        using (organization_id = public.current_org_id() and public.is_manager())
        with check (organization_id = public.current_org_id() and public.is_manager());
    $f$, t);
  end loop;
end $$;

-- Teknisyen kendi is emrinin malzeme/fotografini silebilir
create policy wom_tech_delete on public.work_order_materials for delete to authenticated
  using (exists (select 1 from public.work_orders w
                 where w.id = work_order_materials.work_order_id
                   and w.assigned_technician_id = public.current_technician_id()));

-- FATURALAR (muhasebe + yonetim)
create policy invoices_read on public.invoices for select to authenticated
  using (organization_id = public.current_org_id() and public.is_manager());
create policy invoices_write on public.invoices for all to authenticated
  using (organization_id = public.current_org_id() and public.current_role() in ('owner','admin','accountant'))
  with check (organization_id = public.current_org_id() and public.current_role() in ('owner','admin','accountant'));
create policy invlines_read on public.invoice_lines for select to authenticated
  using (organization_id = public.current_org_id() and public.is_manager());
create policy invlines_write on public.invoice_lines for all to authenticated
  using (organization_id = public.current_org_id() and public.current_role() in ('owner','admin','accountant'))
  with check (organization_id = public.current_org_id() and public.current_role() in ('owner','admin','accountant'));

-- BILDIRIMLER
create policy notif_read on public.notifications for select to authenticated
  using (organization_id = public.current_org_id() and public.is_manager());
create policy notif_insert on public.notifications for insert to authenticated
  with check (organization_id = public.current_org_id());

-- SAYAC (sadece fonksiyon uzerinden)
create policy wo_counters_read on public.wo_counters for select to authenticated
  using (organization_id = public.current_org_id());
