-- EN UYGUN TEKNISYEN ONERISI (mesafe + yetkinlik + marka + is yuku)
create or replace function public.find_best_technicians(p_work_order_id uuid, p_limit int default 5)
returns table (
  technician_id uuid,
  full_name text,
  status public.technician_status,
  distance_km numeric,
  eta_minutes int,
  open_jobs int,
  skill_match boolean,
  brand_match boolean,
  score numeric,
  reason text
) language plpgsql stable security definer set search_path = public, extensions as $$
declare
  v_wo record;
  v_target extensions.geography(Point,4326);
  v_brand text;
  v_needed text;
begin
  select w.*, s.location as site_location, e.brand as elevator_brand, e.drive_type
  into v_wo
  from public.work_orders w
  left join public.sites s on s.id = w.site_id
  left join public.elevators e on e.id = w.elevator_id
  where w.id = p_work_order_id;

  if v_wo is null then return; end if;

  v_target := v_wo.site_location;
  v_brand := lower(coalesce(v_wo.elevator_brand,''));
  v_needed := case
    when v_wo.type in ('breakdown','entrapment') then 'ariza'
    when v_wo.type = 'maintenance' then 'bakim'
    when v_wo.type = 'installation' then 'montaj'
    when v_wo.type = 'modernization' then 'revizyon'
    else 'ariza' end;

  return query
  with base as (
    select
      t.id,
      t.full_name,
      t.status,
      case when v_target is null or t.current_location is null then null
           else round((st_distance(t.current_location, v_target) / 1000.0)::numeric, 2) end as dist_km,
      (select count(*)::int from public.work_orders w2
        where w2.assigned_technician_id = t.id
          and w2.status in ('assigned','accepted','en_route','on_site','in_progress','awaiting_parts')) as open_jobs,
      (v_needed = any(t.skills)) as skill_match,
      (v_brand <> '' and exists (select 1 from unnest(t.brands) b where lower(b) = v_brand)) as brand_match,
      (t.last_location_at is not null and t.last_location_at > now() - interval '15 minutes') as fresh_gps
    from public.technicians t
    where t.organization_id = v_wo.organization_id
      and t.is_active
      and t.status <> 'offline'
  )
  select
    b.id,
    b.full_name,
    b.status,
    b.dist_km,
    case when b.dist_km is null then null
         else greatest(5, round(b.dist_km * 2.5 + 5))::int end as eta_minutes,
    b.open_jobs,
    b.skill_match,
    b.brand_match,
    round(
      -- Mesafe cezasi (km basina 4 puan, konum yoksa sabit ceza)
      coalesce(b.dist_km * 4, 60)
      -- Musaitlik
      + case b.status when 'available' then 0 when 'en_route' then 25 when 'on_site' then 35
                      when 'in_progress' then 35 when 'break' then 15 else 45 end
      -- Acik is yuku
      + b.open_jobs * 12
      -- Yetkinlik
      + case when b.skill_match then 0 else 30 end
      + case when b.brand_match then -10 else 0 end
      + case when b.fresh_gps then 0 else 10 end
    , 2) as score,
    concat_ws(' · ',
      case when b.dist_km is not null then b.dist_km || ' km' else 'konum yok' end,
      case b.status when 'available' then 'bosta' when 'en_route' then 'yolda'
                    when 'on_site' then 'sahada' when 'in_progress' then 'iste'
                    when 'break' then 'molada' else b.status::text end,
      case when b.skill_match then 'yetkin' else 'yetkinlik yok' end,
      case when b.brand_match then 'marka uyumlu' else null end,
      b.open_jobs || ' acik is'
    ) as reason
  from base b
  order by score asc
  limit p_limit;
end $$;

-- IS EMRI ATAMA
create or replace function public.assign_work_order(
  p_work_order_id uuid,
  p_technician_id uuid,
  p_method text default 'manual',
  p_reason text default null
) returns public.work_orders language plpgsql security definer set search_path = public, extensions as $$
declare
  v_wo public.work_orders;
  v_tech record;
begin
  select * into v_tech from public.technicians where id = p_technician_id;
  if v_tech is null then raise exception 'Teknisyen bulunamadi'; end if;

  update public.work_orders
  set assigned_technician_id = p_technician_id,
      assigned_at = now(),
      assigned_by = auth.uid(),
      assignment_method = p_method,
      assignment_reason = p_reason,
      status = case when status in ('draft','pending') then 'assigned'::public.work_order_status else status end
  where id = p_work_order_id
  returning * into v_wo;

  if v_wo is null then raise exception 'Is emri bulunamadi'; end if;

  insert into public.work_order_events
    (organization_id, work_order_id, event_type, to_status, actor_id, actor_name, note, meta)
  values
    (v_wo.organization_id, v_wo.id, 'assigned', v_wo.status, auth.uid(), v_tech.full_name,
     coalesce(p_reason, 'Atama yapildi'), jsonb_build_object('technician_id', p_technician_id, 'method', p_method));

  return v_wo;
end $$;

-- OTOMATIK ATAMA
create or replace function public.auto_assign_work_order(p_work_order_id uuid)
returns public.work_orders language plpgsql security definer set search_path = public, extensions as $$
declare
  v_best record;
begin
  select * into v_best from public.find_best_technicians(p_work_order_id, 1);
  if v_best is null then
    raise exception 'Uygun teknisyen bulunamadi';
  end if;
  return public.assign_work_order(
    p_work_order_id, v_best.technician_id, 'auto',
    'Otomatik atama: ' || v_best.reason
  );
end $$;

-- TEKNISYEN AKSIYONLARI (offline senkron icin idempotent)
create or replace function public.wo_action(
  p_work_order_id uuid,
  p_action text,                    -- accept | start_travel | arrive | start | pause | complete | reject
  p_lat double precision default null,
  p_lng double precision default null,
  p_payload jsonb default '{}'::jsonb,
  p_occurred_at timestamptz default now()
) returns public.work_orders language plpgsql security definer set search_path = public, extensions as $$
declare
  v_wo public.work_orders;
  v_point extensions.geography(Point,4326);
  v_site extensions.geography(Point,4326);
  v_dist numeric;
  v_new public.work_order_status;
begin
  select * into v_wo from public.work_orders where id = p_work_order_id;
  if v_wo is null then raise exception 'Is emri bulunamadi'; end if;

  if p_lat is not null and p_lng is not null then
    v_point := st_setsrid(st_makepoint(p_lng, p_lat), 4326)::extensions.geography;
  end if;

  if p_action = 'accept' then
    if v_wo.accepted_at is not null then return v_wo; end if;
    update public.work_orders set status = 'accepted', accepted_at = p_occurred_at
      where id = p_work_order_id returning * into v_wo;

  elsif p_action = 'start_travel' then
    if v_wo.en_route_at is not null then return v_wo; end if;
    update public.work_orders
      set status = 'en_route', en_route_at = p_occurred_at,
          accepted_at = coalesce(accepted_at, p_occurred_at)
      where id = p_work_order_id returning * into v_wo;
    update public.technicians set status = 'en_route' where id = v_wo.assigned_technician_id;

  elsif p_action = 'arrive' then
    if v_wo.arrived_at is not null then return v_wo; end if;
    select location into v_site from public.sites where id = v_wo.site_id;
    if v_point is not null and v_site is not null then
      v_dist := round(st_distance(v_point, v_site)::numeric, 2);
    end if;
    update public.work_orders
      set status = 'on_site', arrived_at = p_occurred_at,
          arrival_location = coalesce(v_point, arrival_location),
          arrival_distance_m = coalesce(v_dist, arrival_distance_m),
          travel_minutes = case when en_route_at is not null
            then greatest(0, round(extract(epoch from (p_occurred_at - en_route_at))/60)::int) end
      where id = p_work_order_id returning * into v_wo;
    update public.technicians set status = 'on_site' where id = v_wo.assigned_technician_id;

  elsif p_action = 'start' then
    if v_wo.started_at is not null then
      update public.work_orders set status = 'in_progress' where id = p_work_order_id returning * into v_wo;
      return v_wo;
    end if;
    update public.work_orders
      set status = 'in_progress', started_at = p_occurred_at,
          arrived_at = coalesce(arrived_at, p_occurred_at)
      where id = p_work_order_id returning * into v_wo;
    update public.technicians set status = 'in_progress'::public.technician_status
      where id = v_wo.assigned_technician_id;

  elsif p_action = 'complete' then
    if v_wo.completed_at is not null then return v_wo; end if;
    update public.work_orders
      set status = 'completed',
          completed_at = p_occurred_at,
          started_at = coalesce(started_at, p_occurred_at),
          duration_minutes = greatest(0, round(extract(epoch from (p_occurred_at - coalesce(started_at, arrived_at, p_occurred_at)))/60)::int - paused_minutes),
          labor_minutes = greatest(0, round(extract(epoch from (p_occurred_at - coalesce(started_at, arrived_at, p_occurred_at)))/60)::int - paused_minutes),
          diagnosis = coalesce(p_payload->>'diagnosis', diagnosis),
          work_done = coalesce(p_payload->>'work_done', work_done),
          root_cause = coalesce(p_payload->>'root_cause', root_cause),
          recommendation = coalesce(p_payload->>'recommendation', recommendation),
          needs_followup = coalesce((p_payload->>'needs_followup')::boolean, needs_followup),
          checklist = coalesce(p_payload->'checklist', checklist),
          entrapment_released_at = case when is_entrapment then coalesce(entrapment_released_at, p_occurred_at) else entrapment_released_at end,
          sla_breached = (sla_due_at is not null and coalesce(arrived_at, p_occurred_at) > sla_due_at)
      where id = p_work_order_id returning * into v_wo;

    -- Bakim ise asansorun bakim tarihlerini guncelle
    if v_wo.type = 'maintenance' and v_wo.elevator_id is not null then
      update public.elevators
        set last_maintenance_at = p_occurred_at,
            next_maintenance_due = (p_occurred_at + (maintenance_interval_days || ' days')::interval)::date
        where id = v_wo.elevator_id;
    end if;

    update public.technicians set status = 'available' where id = v_wo.assigned_technician_id;

  elsif p_action = 'reject' then
    update public.work_orders
      set status = 'pending', assigned_technician_id = null, assigned_at = null,
          assignment_method = null,
          assignment_reason = coalesce(p_payload->>'reason', 'Teknisyen reddetti')
      where id = p_work_order_id returning * into v_wo;

  elsif p_action = 'pause' then
    update public.work_orders
      set paused_minutes = paused_minutes + coalesce((p_payload->>'minutes')::int, 0),
          status = coalesce((p_payload->>'status')::public.work_order_status, 'awaiting_parts')
      where id = p_work_order_id returning * into v_wo;
  else
    raise exception 'Bilinmeyen aksiyon: %', p_action;
  end if;

  insert into public.work_order_events
    (organization_id, work_order_id, event_type, to_status, actor_id, note, location, occurred_at, meta)
  values
    (v_wo.organization_id, v_wo.id, p_action, v_wo.status, auth.uid(), null, v_point, p_occurred_at, p_payload);

  return v_wo;
end $$;

-- Toplam tutar hesabi
create or replace function public.recalc_work_order_total(p_work_order_id uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  update public.work_orders w
  set materials_total = coalesce((select sum(total) from public.work_order_materials m where m.work_order_id = w.id), 0),
      labor_total = round(coalesce(labor_minutes,0) / 60.0 * coalesce(labor_rate,0), 2),
      total_amount = round(
        (coalesce((select sum(total) from public.work_order_materials m where m.work_order_id = w.id), 0)
         + coalesce(labor_minutes,0) / 60.0 * coalesce(labor_rate,0) - coalesce(discount,0))
        * (1 + coalesce(tax_rate,0)/100.0), 2)
  where w.id = p_work_order_id;
end $$;
