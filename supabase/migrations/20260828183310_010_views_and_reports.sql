-- Is emri detay gorunumu
create or replace view public.v_work_orders with (security_invoker = on) as
select
  w.id, w.organization_id, w.wo_number, w.type, w.status, w.priority, w.title, w.description,
  w.source, w.is_entrapment, w.entrapment_person_count,
  w.customer_id, c.name as customer_name, c.phone as customer_phone,
  w.site_id, s.name as site_name, s.address as site_address, s.district as site_district,
  s.entrance_code, s.key_note, s.contact_name as site_contact_name, s.contact_phone as site_contact_phone,
  extensions.st_y(s.location::extensions.geometry) as site_lat,
  extensions.st_x(s.location::extensions.geometry) as site_lng,
  w.elevator_id, e.code as elevator_code, e.brand as elevator_brand, e.model as elevator_model,
  e.elevator_type, e.drive_type, e.stops, e.capacity_kg, e.control_panel_brand, e.inspection_label,
  w.assigned_technician_id, t.full_name as technician_name, t.phone as technician_phone, t.status as technician_status,
  extensions.st_y(t.current_location::extensions.geometry) as technician_lat,
  extensions.st_x(t.current_location::extensions.geometry) as technician_lng,
  t.last_location_at as technician_location_at,
  w.assigned_at, w.assignment_method, w.assignment_reason,
  w.scheduled_start, w.sla_due_at, w.sla_breached,
  w.accepted_at, w.en_route_at, w.arrived_at, w.started_at, w.completed_at,
  w.duration_minutes, w.travel_minutes, w.arrival_distance_m,
  w.diagnosis, w.work_done, w.root_cause, w.recommendation, w.needs_followup, w.checklist,
  w.customer_signature_path, w.customer_signature_name, w.signed_at,
  w.is_billable, w.labor_minutes, w.labor_rate, w.labor_total, w.materials_total, w.total_amount,
  w.invoice_id, w.customer_rating,
  (select count(*) from public.work_order_photos p where p.work_order_id = w.id) as photo_count,
  (select count(*) from public.work_order_materials m where m.work_order_id = w.id) as material_count,
  case when w.status not in ('completed','invoiced','cancelled') and w.sla_due_at is not null
       then round(extract(epoch from (w.sla_due_at - now()))/60)::int end as sla_minutes_left,
  w.created_at, w.updated_at
from public.work_orders w
left join public.customers c on c.id = w.customer_id
left join public.sites s on s.id = w.site_id
left join public.elevators e on e.id = w.elevator_id
left join public.technicians t on t.id = w.assigned_technician_id;

-- Canli teknisyen haritasi
create or replace view public.v_technicians_live with (security_invoker = on) as
select
  t.id, t.organization_id, t.full_name, t.phone, t.status, t.skills, t.brands,
  t.vehicle_plate, t.battery_level, t.last_location_at,
  extensions.st_y(t.current_location::extensions.geometry) as lat,
  extensions.st_x(t.current_location::extensions.geometry) as lng,
  (t.last_location_at is not null and t.last_location_at > now() - interval '5 minutes') as is_online,
  (select count(*)::int from public.work_orders w
     where w.assigned_technician_id = t.id
       and w.status in ('assigned','accepted','en_route','on_site','in_progress','awaiting_parts')) as open_jobs,
  (select count(*)::int from public.work_orders w
     where w.assigned_technician_id = t.id and w.status in ('completed','invoiced')
       and w.completed_at::date = current_date) as completed_today,
  (select w.id from public.work_orders w
     where w.assigned_technician_id = t.id
       and w.status in ('en_route','on_site','in_progress')
     order by w.updated_at desc limit 1) as active_work_order_id,
  (select w.wo_number from public.work_orders w
     where w.assigned_technician_id = t.id
       and w.status in ('en_route','on_site','in_progress')
     order by w.updated_at desc limit 1) as active_wo_number
from public.technicians t
where t.is_active;

-- Asansor saglik karnesi (tekrarlayan ariza tespiti -> yenileme teklifi)
create or replace view public.v_elevator_health with (security_invoker = on) as
select
  e.id as elevator_id, e.organization_id, e.code, e.brand, e.model, e.elevator_type,
  e.installation_date, e.inspection_label, e.next_maintenance_due, e.last_maintenance_at,
  s.id as site_id, s.name as site_name, s.address,
  c.id as customer_id, c.name as customer_name,
  (select count(*) from public.work_orders w
     where w.elevator_id = e.id and w.type in ('breakdown','entrapment')
       and w.created_at > now() - interval '12 months') as breakdowns_12m,
  (select count(*) from public.work_orders w
     where w.elevator_id = e.id and w.type = 'entrapment'
       and w.created_at > now() - interval '12 months') as entrapments_12m,
  (select coalesce(sum(w.materials_total),0) from public.work_orders w
     where w.elevator_id = e.id and w.created_at > now() - interval '12 months') as parts_cost_12m,
  (select max(w.created_at) from public.work_orders w
     where w.elevator_id = e.id and w.type in ('breakdown','entrapment')) as last_breakdown_at,
  case
    when (select count(*) from public.work_orders w
            where w.elevator_id = e.id and w.type in ('breakdown','entrapment')
              and w.created_at > now() - interval '12 months') >= 4
      then 'modernization'
    when (select count(*) from public.work_orders w
            where w.elevator_id = e.id and w.type in ('breakdown','entrapment')
              and w.created_at > now() - interval '12 months') >= 3
      then 'review'
    else 'ok'
  end as health_flag,
  case when e.installation_date is not null
       then extract(year from age(current_date, e.installation_date))::int end as age_years
from public.elevators e
join public.sites s on s.id = e.site_id
join public.customers c on c.id = s.customer_id
where e.is_active;

-- Teknisyen performansi
create or replace view public.v_technician_performance with (security_invoker = on) as
select
  t.id as technician_id, t.organization_id, t.full_name,
  count(w.id) filter (where w.completed_at::date = current_date) as jobs_today,
  count(w.id) filter (where w.completed_at > now() - interval '7 days') as jobs_7d,
  count(w.id) filter (where w.completed_at > now() - interval '30 days') as jobs_30d,
  round(avg(w.duration_minutes) filter (where w.completed_at > now() - interval '30 days'))::int as avg_duration_min,
  round(avg(w.travel_minutes) filter (where w.completed_at > now() - interval '30 days'))::int as avg_travel_min,
  count(w.id) filter (where w.sla_breached and w.completed_at > now() - interval '30 days') as sla_breaches_30d,
  round(avg(w.customer_rating) filter (where w.customer_rating is not null), 2) as avg_rating,
  coalesce(sum(w.total_amount) filter (where w.completed_at > now() - interval '30 days'), 0) as revenue_30d
from public.technicians t
left join public.work_orders w on w.assigned_technician_id = t.id and w.status in ('completed','invoiced')
where t.is_active
group by t.id, t.organization_id, t.full_name;

-- Arac stogu / kritik seviye
create or replace view public.v_stock_levels with (security_invoker = on) as
select
  si.id, si.organization_id, si.quantity,
  l.id as location_id, l.name as location_name, l.type as location_type, l.technician_id,
  t.full_name as technician_name,
  m.id as material_id, m.code, m.name as material_name, m.unit, m.barcode,
  m.cost_price, m.sale_price, m.category,
  greatest(si.min_quantity, m.min_stock) as min_level,
  (si.quantity < greatest(si.min_quantity, m.min_stock)) as is_low
from public.stock_items si
join public.stock_locations l on l.id = si.location_id
join public.materials m on m.id = si.material_id
left join public.technicians t on t.id = l.technician_id;

-- Panel ozeti
create or replace function public.dashboard_stats(p_org uuid default null)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare
  v_org uuid := coalesce(p_org, public.current_org_id());
  v_res jsonb;
begin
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
    'low_stock_count', (select count(*) from public.v_stock_levels where organization_id = v_org and is_low),
    'critical_elevators', (select count(*) from public.v_elevator_health where organization_id = v_org and health_flag <> 'ok')
  ) into v_res;
  return v_res;
end $$;
