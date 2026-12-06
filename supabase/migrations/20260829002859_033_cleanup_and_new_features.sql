-- C: dashboard_stats'taki kullanilmayan p_org parametresi kaldirildi (guvenlik
-- duzeltmesinden kalma, fonksiyon zaten yalnizca current_org_id() kullaniyor)
drop function if exists public.dashboard_stats(uuid);

create or replace function public.dashboard_stats()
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
grant execute on function public.dashboard_stats() to authenticated;

-- TEKNISYEN KENDI FOTOGRAFINI SILEBILIR (yanlislikla cektigi fotografi kaldirabilsin;
-- silme yetkisi artik sadece yoneticide degil)
create policy wop_tech_delete on public.work_order_photos for delete to authenticated
  using (exists (select 1 from public.work_orders w
                 where w.id = work_order_photos.work_order_id
                   and w.assigned_technician_id = public.current_technician_id()));

create policy "tech own photo delete" on storage.objects for delete to authenticated
  using (
    bucket_id = 'wo-photos'
    and (storage.foldername(name))[1] = public.current_org_id()::text
    and exists (
      select 1 from public.work_orders w
      where w.id::text = (storage.foldername(name))[2]
        and w.assigned_technician_id = public.current_technician_id()
    )
  );

-- TEKNISYEN OLUSTURMA/GUNCELLEME: mesai saatleri + ev/depo konumu eklendi
create or replace function public.create_technician_invite(
  p_full_name text,
  p_phone text default null,
  p_email text default null,
  p_employee_code text default null,
  p_skills text[] default '{}',
  p_brands text[] default '{}',
  p_vehicle_plate text default null,
  p_role public.user_role default 'technician',
  p_certifications jsonb default '[]'::jsonb,
  p_work_start time default '08:30',
  p_work_end time default '18:00',
  p_home_lat double precision default null,
  p_home_lng double precision default null
) returns table (invitation_id uuid, code text, technician_id uuid, expires_at timestamptz)
language plpgsql security definer set search_path = public, extensions as $$
declare
  v_org uuid := public.current_org_id();
  v_tech uuid;
  v_inv public.invitations;
begin
  if v_org is null or public.current_role() not in ('owner','admin') then
    raise exception 'Bu islem icin yetkiniz yok' using errcode = '42501';
  end if;
  if coalesce(trim(p_full_name), '') = '' then
    raise exception 'Ad soyad zorunludur';
  end if;

  if p_role = 'technician' then
    insert into public.technicians (
      organization_id, full_name, phone, employee_code, skills, brands,
      vehicle_plate, certifications, status, is_active, work_start, work_end,
      home_base, home_base_address
    ) values (
      v_org, p_full_name, p_phone, nullif(trim(coalesce(p_employee_code,'')), ''),
      p_skills, p_brands, p_vehicle_plate, p_certifications, 'offline', true,
      coalesce(p_work_start, '08:30'), coalesce(p_work_end, '18:00'),
      case when p_home_lat is not null and p_home_lng is not null
           then st_setsrid(st_makepoint(p_home_lng, p_home_lat), 4326)::extensions.geography end,
      null
    ) returning id into v_tech;

    insert into public.stock_locations (organization_id, name, type, technician_id)
    values (v_org,
            p_full_name || ' - Arac' || coalesce(' (' || p_vehicle_plate || ')', ''),
            'vehicle', v_tech);
  end if;

  insert into public.invitations (organization_id, email, role, full_name, phone, technician_id, created_by)
  values (v_org, nullif(trim(coalesce(p_email,'')), ''), p_role, p_full_name, p_phone, v_tech, auth.uid())
  returning * into v_inv;

  return query select v_inv.id, v_inv.code, v_tech, v_inv.expires_at;
end $$;

-- Var olan teknisyenin yetkinlik, plaka, mesai ve ev konumunu gunceller
create or replace function public.update_technician_profile(
  p_technician_id uuid,
  p_full_name text,
  p_phone text default null,
  p_employee_code text default null,
  p_skills text[] default '{}',
  p_brands text[] default '{}',
  p_vehicle_plate text default null,
  p_work_start time default '08:30',
  p_work_end time default '18:00',
  p_home_lat double precision default null,
  p_home_lng double precision default null
) returns public.technicians language plpgsql security definer set search_path = public, extensions as $$
declare
  v_org uuid := public.current_org_id();
  v_row public.technicians;
begin
  if v_org is null or not public.is_manager() then
    raise exception 'Bu islem icin yetkiniz yok' using errcode = '42501';
  end if;

  update public.technicians
  set full_name = p_full_name, phone = p_phone,
      employee_code = nullif(trim(coalesce(p_employee_code,'')), ''),
      skills = p_skills, brands = p_brands, vehicle_plate = p_vehicle_plate,
      work_start = coalesce(p_work_start, work_start),
      work_end = coalesce(p_work_end, work_end),
      home_base = case when p_home_lat is not null and p_home_lng is not null
                       then st_setsrid(st_makepoint(p_home_lng, p_home_lat), 4326)::extensions.geography
                       else home_base end
  where id = p_technician_id and organization_id = v_org
  returning * into v_row;

  if v_row is null then raise exception 'Teknisyen bulunamadi' using errcode = '42501'; end if;
  return v_row;
end $$;

revoke all on function public.create_technician_invite(text,text,text,text,text[],text[],text,public.user_role,jsonb,time,time,double precision,double precision) from public, anon;
grant execute on function public.create_technician_invite(text,text,text,text,text[],text[],text,public.user_role,jsonb,time,time,double precision,double precision) to authenticated;
revoke all on function public.update_technician_profile(uuid,text,text,text,text[],text[],text,time,time,double precision,double precision) from public, anon;
grant execute on function public.update_technician_profile(uuid,text,text,text,text[],text[],text,time,time,double precision,double precision) to authenticated;

-- Teknisyen ev/depo konumunu lat/lng olarak okuyabilmek icin view
create or replace view public.v_technicians with (security_invoker = on) as
select
  t.*,
  extensions.st_y(t.home_base::extensions.geometry) as home_lat,
  extensions.st_x(t.home_base::extensions.geometry) as home_lng
from public.technicians t;
