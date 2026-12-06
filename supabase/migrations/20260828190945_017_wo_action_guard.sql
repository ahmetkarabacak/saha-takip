-- Teknisyen aksiyonlari: yalnizca kendi firmasinin, kendisine atanan isi
create or replace function public.wo_action(
  p_work_order_id uuid,
  p_action text,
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
begin
  -- Yetki kontrolu (firma + atama)
  v_wo := public.assert_wo_access(p_work_order_id, false);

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
    update public.technicians set status = 'busy' where id = v_wo.assigned_technician_id;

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
          customer_signature_name = coalesce(p_payload->>'signature_name', customer_signature_name),
          customer_signature_title = coalesce(p_payload->>'signature_title', customer_signature_title),
          customer_signature_path = coalesce(p_payload->>'signature_path', customer_signature_path),
          signed_at = case when p_payload->>'signature_path' is not null then coalesce(signed_at, p_occurred_at) else signed_at end,
          entrapment_released_at = case when is_entrapment then coalesce(entrapment_released_at, p_occurred_at) else entrapment_released_at end,
          sla_breached = (sla_due_at is not null and coalesce(arrived_at, p_occurred_at) > sla_due_at)
      where id = p_work_order_id returning * into v_wo;

    if v_wo.type = 'maintenance' and v_wo.elevator_id is not null then
      update public.elevators
        set last_maintenance_at = p_occurred_at,
            next_maintenance_due = (p_occurred_at + (maintenance_interval_days || ' days')::interval)::date
        where id = v_wo.elevator_id;
    end if;

    perform public.recalc_work_order_total(p_work_order_id);
    select * into v_wo from public.work_orders where id = p_work_order_id;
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
    (organization_id, work_order_id, event_type, to_status, actor_id, location, occurred_at, meta)
  values
    (v_wo.organization_id, v_wo.id, p_action, v_wo.status, auth.uid(), v_point, p_occurred_at, p_payload);

  return v_wo;
end $$;

revoke all on function public.wo_action(uuid, text, double precision, double precision, jsonb, timestamptz) from public, anon;
grant execute on function public.wo_action(uuid, text, double precision, double precision, jsonb, timestamptz) to authenticated;
