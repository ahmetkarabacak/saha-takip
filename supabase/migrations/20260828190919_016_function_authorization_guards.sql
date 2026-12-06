-- SECURITY DEFINER fonksiyonlar RLS'i atladigi icin yetki kontrolu fonksiyon icinde yapilir.

-- Ortak kontrol: is emri cagiranin firmasina ait mi?
create or replace function public.assert_wo_access(p_work_order_id uuid, p_require_manager boolean default false)
returns public.work_orders language plpgsql stable security definer set search_path = public as $$
declare
  v_wo public.work_orders;
  v_org uuid := public.current_org_id();
begin
  if v_org is null then
    raise exception 'Yetkisiz erisim' using errcode = '42501';
  end if;

  select * into v_wo from public.work_orders where id = p_work_order_id;
  if v_wo is null or v_wo.organization_id <> v_org then
    raise exception 'Is emri bulunamadi' using errcode = '42501';
  end if;

  if p_require_manager and not public.is_manager() then
    raise exception 'Bu islem icin yetkiniz yok' using errcode = '42501';
  end if;

  -- Teknisyen yalnizca kendine atanan (veya atanmamis) isi degistirebilir
  if not public.is_manager() then
    if v_wo.assigned_technician_id is distinct from public.current_technician_id() then
      raise exception 'Bu is size atanmamis' using errcode = '42501';
    end if;
  end if;

  return v_wo;
end $$;

revoke all on function public.assert_wo_access(uuid, boolean) from public, anon, authenticated;

-- ATAMA: sadece yoneticiler, sadece kendi firmasinda
create or replace function public.assign_work_order(
  p_work_order_id uuid,
  p_technician_id uuid,
  p_method text default 'manual',
  p_reason text default null
) returns public.work_orders language plpgsql security definer set search_path = public, extensions as $$
declare
  v_wo public.work_orders;
  v_tech record;
  v_org uuid := public.current_org_id();
begin
  if v_org is null or not public.is_manager() then
    raise exception 'Bu islem icin yetkiniz yok' using errcode = '42501';
  end if;

  select * into v_tech from public.technicians
   where id = p_technician_id and organization_id = v_org;
  if v_tech is null then raise exception 'Teknisyen bulunamadi' using errcode = '42501'; end if;

  update public.work_orders
  set assigned_technician_id = p_technician_id,
      assigned_at = now(),
      assigned_by = auth.uid(),
      assignment_method = p_method,
      assignment_reason = p_reason,
      status = case when status in ('draft','pending') then 'assigned'::public.work_order_status else status end
  where id = p_work_order_id and organization_id = v_org
  returning * into v_wo;

  if v_wo is null then raise exception 'Is emri bulunamadi' using errcode = '42501'; end if;

  insert into public.work_order_events
    (organization_id, work_order_id, event_type, to_status, actor_id, actor_name, note, meta)
  values
    (v_wo.organization_id, v_wo.id, 'assigned', v_wo.status, auth.uid(), v_tech.full_name,
     coalesce(p_reason, 'Atama yapildi'), jsonb_build_object('technician_id', p_technician_id, 'method', p_method));

  return v_wo;
end $$;

-- ONERI LISTESI: sadece kendi firmasinin is emri icin
create or replace function public.find_best_technicians(p_work_order_id uuid, p_limit int default 5)
returns table (
  technician_id uuid, full_name text, status public.technician_status,
  distance_km numeric, eta_minutes int, open_jobs int,
  skill_match boolean, brand_match boolean, score numeric, reason text
) language plpgsql stable security definer set search_path = public, extensions as $$
declare
  v_wo record;
  v_target extensions.geography(Point,4326);
  v_brand text;
  v_needed text;
  v_org uuid := public.current_org_id();
begin
  select w.*, s.location as site_location, e.brand as elevator_brand
  into v_wo
  from public.work_orders w
  left join public.sites s on s.id = w.site_id
  left join public.elevators e on e.id = w.elevator_id
  where w.id = p_work_order_id and w.organization_id = v_org;

  if v_wo is null then return; end if;

  v_target := v_wo.site_location;
  v_brand := lower(coalesce(v_wo.elevator_brand,''));
  v_needed := case
    when v_wo.type in ('breakdown','entrapment') then 'ariza'
    when v_wo.type = 'maintenance' then 'bakim'
    when v_wo.type = 'installation' then 'montaj'
    when v_wo.type in ('modernization','revision') then 'revizyon'
    else 'ariza' end;

  return query
  with base as (
    select
      t.id, t.full_name, t.status,
      case when v_target is null or t.current_location is null then null
           else round((st_distance(t.current_location, v_target) / 1000.0)::numeric, 2) end as dist_km,
      (select count(*)::int from public.work_orders w2
        where w2.assigned_technician_id = t.id
          and w2.status in ('assigned','accepted','en_route','on_site','in_progress','awaiting_parts')) as open_jobs,
      (v_needed = any(t.skills)) as skill_match,
      (v_brand <> '' and exists (select 1 from unnest(t.brands) b where lower(b) = v_brand)) as brand_match,
      (t.last_location_at is not null and t.last_location_at > now() - interval '15 minutes') as fresh_gps
    from public.technicians t
    where t.organization_id = v_wo.organization_id and t.is_active and t.status <> 'offline'
  )
  select
    b.id, b.full_name, b.status, b.dist_km,
    case when b.dist_km is null then null else greatest(5, round(b.dist_km * 2.5 + 5))::int end,
    b.open_jobs, b.skill_match, b.brand_match,
    round(
      coalesce(b.dist_km * 4, 60)
      + case b.status when 'available' then 0 when 'break' then 15 when 'en_route' then 25
                      when 'on_site' then 35 when 'busy' then 40 else 45 end
      + b.open_jobs * 12
      + case when b.skill_match then 0 else 30 end
      + case when b.brand_match then -10 else 0 end
      + case when b.fresh_gps then 0 else 10 end
    , 2),
    concat_ws(' · ',
      case when b.dist_km is not null then b.dist_km || ' km' else 'konum yok' end,
      case b.status when 'available' then 'bosta' when 'en_route' then 'yolda'
                    when 'on_site' then 'sahada' when 'busy' then 'iste'
                    when 'break' then 'molada' else b.status::text end,
      case when b.skill_match then 'yetkin' else 'yetkinlik yok' end,
      case when b.brand_match then 'marka uyumlu' else null end,
      b.open_jobs || ' acik is')
  from base b
  order by 9 asc
  limit p_limit;
end $$;

-- OTOMATIK ATAMA: yetki kontrolu assign_work_order icinde
create or replace function public.auto_assign_work_order(p_work_order_id uuid)
returns public.work_orders language plpgsql security definer set search_path = public, extensions as $$
declare v_best record;
begin
  select * into v_best from public.find_best_technicians(p_work_order_id, 1);
  if v_best is null then raise exception 'Uygun teknisyen bulunamadi'; end if;
  return public.assign_work_order(p_work_order_id, v_best.technician_id, 'auto',
    'Otomatik atama: ' || v_best.reason);
end $$;

-- KONUM: teknisyen yalnizca kendi konumunu yazabilir
create or replace function public.update_technician_location(
  p_technician_id uuid, p_lat double precision, p_lng double precision,
  p_accuracy numeric default null, p_speed numeric default null, p_heading numeric default null,
  p_battery int default null, p_work_order_id uuid default null,
  p_recorded_at timestamptz default now()
) returns void language plpgsql security definer set search_path = public, extensions as $$
declare
  v_org uuid;
  v_profile uuid;
  v_point extensions.geography(Point,4326);
begin
  select organization_id, profile_id into v_org, v_profile
  from public.technicians where id = p_technician_id;

  if v_org is null or v_org <> public.current_org_id() then
    raise exception 'Yetkisiz erisim' using errcode = '42501';
  end if;
  if v_profile is distinct from auth.uid() and not public.is_manager() then
    raise exception 'Baska teknisyenin konumu guncellenemez' using errcode = '42501';
  end if;

  v_point := st_setsrid(st_makepoint(p_lng, p_lat), 4326)::extensions.geography;

  insert into public.technician_locations
    (organization_id, technician_id, work_order_id, location, accuracy, speed, heading, battery_level, recorded_at)
  values
    (v_org, p_technician_id, p_work_order_id, v_point, p_accuracy, p_speed, p_heading, p_battery, p_recorded_at);

  update public.technicians
  set current_location = v_point, current_accuracy = p_accuracy, current_speed = p_speed,
      current_heading = p_heading, battery_level = coalesce(p_battery, battery_level),
      last_location_at = p_recorded_at
  where id = p_technician_id
    and (last_location_at is null or last_location_at <= p_recorded_at);
end $$;

-- PANEL OZETI: her zaman cagiranin firmasi
create or replace function public.dashboard_stats(p_org uuid default null)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare
  v_org uuid := public.current_org_id();
  v_res jsonb;
begin
  if v_org is null then raise exception 'Yetkisiz erisim' using errcode = '42501'; end if;
  select jsonb_build_object(
    'open_orders', (select count(*) from public.work_orders where organization_id = v_org and status in ('pending','assigned','accepted','en_route','on_site','in_progress','awaiting_parts','awaiting_photo')),
    'unassigned', (select count(*) from public.work_orders where organization_id = v_org and status = 'pending'),
    'entrapments_open', (select count(*) from public.work_orders where organization_id = v_org and is_entrapment and status not in ('completed','invoiced','cancelled')),
    'sla_risk', (select count(*) from public.work_orders where organization_id = v_org and status not in ('completed','invoiced','cancelled') and sla_due_at < now() + interval '30 minutes'),
    'completed_today', (select count(*) from public.work_orders where organization_id = v_org and completed_at::date = current_date),
    'avg_duration_today', (select coalesce(round(avg(duration_minutes)),0) from public.work_orders where organization_id = v_org and completed_at::date = current_date),
    'technicians_online', (select count(*) from public.technicians where organization_id = v_org and is_active and last_location_at > now() - interval '5 minutes'),
    'technicians_available', (select count(*) from public.technicians where organization_id = v_org and is_active and status = 'available'),
    'technicians_total', (select count(*) from public.technicians where organization_id = v_org and is_active),
    'maintenance_due_7d', (select count(*) from public.elevators where organization_id = v_org and is_active and next_maintenance_due <= current_date + 7),
    'maintenance_overdue', (select count(*) from public.elevators where organization_id = v_org and is_active and next_maintenance_due < current_date),
    'revenue_month', (select coalesce(sum(total_amount),0) from public.work_orders where organization_id = v_org and completed_at >= date_trunc('month', now())),
    'low_stock_count', (select count(*) from public.stock_items si join public.stock_locations l on l.id = si.location_id join public.materials m on m.id = si.material_id where si.organization_id = v_org and si.quantity < greatest(si.min_quantity, m.min_stock)),
    'critical_elevators', (select count(*) from public.v_elevator_health where organization_id = v_org and health_flag <> 'ok')
  ) into v_res;
  return v_res;
end $$;

-- BAKIM URETIMI: sadece yoneticiler, kendi firmasi icin
create or replace function public.generate_due_maintenance_orders(p_org uuid default null, p_days_ahead int default 3)
returns int language plpgsql security definer set search_path = public, extensions as $$
declare
  r record; v_count int := 0; v_org uuid := public.current_org_id();
begin
  if v_org is null or not public.is_manager() then
    raise exception 'Bu islem icin yetkiniz yok' using errcode = '42501';
  end if;

  for r in
    select mp.*, e.site_id, e.code as elevator_code, s.customer_id, s.name as site_name
    from public.maintenance_plans mp
    join public.elevators e on e.id = mp.elevator_id and e.is_active
    join public.sites s on s.id = e.site_id
    where mp.is_active and mp.organization_id = v_org
      and mp.next_due_date <= current_date + p_days_ahead
      and not exists (
        select 1 from public.work_orders w
        where w.elevator_id = mp.elevator_id and w.type = 'maintenance'
          and w.status not in ('completed','invoiced','cancelled'))
  loop
    insert into public.work_orders (
      organization_id, type, status, priority, customer_id, site_id, elevator_id, contract_id,
      title, description, source, scheduled_start, assigned_technician_id, checklist, assignment_method
    ) values (
      r.organization_id, 'maintenance',
      case when r.preferred_technician_id is null then 'pending' else 'assigned' end,
      'normal', r.customer_id, r.site_id, r.elevator_id, r.contract_id,
      'Periyodik Bakim - ' || r.site_name || ' / ' || r.elevator_code,
      'Mevzuat geregi aylik periyodik bakim.', 'auto_maintenance',
      r.next_due_date::timestamptz + time '09:00', r.preferred_technician_id, r.checklist_template,
      case when r.preferred_technician_id is null then null else 'auto' end
    );

    update public.maintenance_plans
    set last_generated_at = now(),
        next_due_date = greatest(current_date, next_due_date) + (interval_days || ' days')::interval
    where id = r.id;

    v_count := v_count + 1;
  end loop;
  return v_count;
end $$;

-- FATURA TASLAGI: yalnizca muhasebe/yonetim
create or replace function public.create_invoice_draft(p_work_order_id uuid)
returns public.invoices language plpgsql security definer set search_path = public as $$
declare
  v_wo record; v_inv public.invoices; v_no text; v_seq int; v_labor numeric;
  v_org uuid := public.current_org_id();
begin
  if v_org is null or public.current_role() not in ('owner','admin','accountant') then
    raise exception 'Bu islem icin yetkiniz yok' using errcode = '42501';
  end if;

  select w.*, c.name as customer_name, c.payment_term_days, s.name as site_name, e.code as elevator_code
  into v_wo
  from public.work_orders w
  left join public.customers c on c.id = w.customer_id
  left join public.sites s on s.id = w.site_id
  left join public.elevators e on e.id = w.elevator_id
  where w.id = p_work_order_id and w.organization_id = v_org;

  if v_wo is null then raise exception 'Is emri bulunamadi' using errcode = '42501'; end if;
  if v_wo.customer_id is null then raise exception 'Is emrinde musteri tanimli degil'; end if;
  if v_wo.invoice_id is not null then
    select * into v_inv from public.invoices where id = v_wo.invoice_id;
    return v_inv;
  end if;

  select count(*)::int + 1 into v_seq from public.invoices where organization_id = v_org;
  v_no := 'FT-' || to_char(now(),'YYYY') || '-' || lpad(v_seq::text, 5, '0');

  insert into public.invoices (organization_id, invoice_no, customer_id, work_order_id, status, issue_date, due_date, notes, created_by)
  values (v_org, v_no, v_wo.customer_id, v_wo.id, 'draft', current_date,
          current_date + coalesce(v_wo.payment_term_days, 30),
          concat_ws(' / ', v_wo.wo_number, v_wo.site_name, v_wo.elevator_code), auth.uid())
  returning * into v_inv;

  v_labor := round(coalesce(v_wo.labor_minutes,0)/60.0 * coalesce(v_wo.labor_rate,0), 2);
  if v_labor > 0 then
    insert into public.invoice_lines (organization_id, invoice_id, description, quantity, unit, unit_price, tax_rate, sort_order)
    values (v_org, v_inv.id, 'Iscilik (' || coalesce(v_wo.labor_minutes,0) || ' dk)',
            round(coalesce(v_wo.labor_minutes,0)/60.0, 2), 'saat', coalesce(v_wo.labor_rate,0), v_wo.tax_rate, 0);
  end if;

  insert into public.invoice_lines (organization_id, invoice_id, description, quantity, unit, unit_price, tax_rate, sort_order)
  select v_org, v_inv.id, m.name_snapshot, m.quantity, m.unit, m.unit_price, m.tax_rate,
         row_number() over (order by m.created_at) + 1
  from public.work_order_materials m
  where m.work_order_id = p_work_order_id and not m.is_warranty;

  update public.invoices i
  set subtotal = t.sub, tax_total = t.tax, total = t.sub + t.tax
  from (select coalesce(sum(line_total),0) as sub,
               coalesce(sum(line_total * tax_rate / 100.0),0) as tax
        from public.invoice_lines where invoice_id = v_inv.id) t
  where i.id = v_inv.id
  returning i.* into v_inv;

  update public.work_orders set invoice_id = v_inv.id, status = 'invoiced' where id = p_work_order_id;
  return v_inv;
end $$;

-- Ic kullanim fonksiyonlari API'den kapatilir
revoke execute on function public.queue_notification(uuid, public.notification_channel, text, text, uuid, uuid, text, text) from authenticated;
revoke execute on function public.recalc_work_order_total(uuid) from authenticated;
revoke execute on function public.current_org_id() from authenticated;
revoke execute on function public.current_role() from authenticated;
revoke execute on function public.current_technician_id() from authenticated;
revoke execute on function public.is_manager() from authenticated;
