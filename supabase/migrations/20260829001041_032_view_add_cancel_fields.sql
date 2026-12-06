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
  w.created_at, w.updated_at,
  w.cancelled_at, w.cancel_reason
from public.work_orders w
left join public.customers c on c.id = w.customer_id
left join public.sites s on s.id = w.site_id
left join public.elevators e on e.id = w.elevator_id
left join public.technicians t on t.id = w.assigned_technician_id;
