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
  select w.*, s.location as site_location, e.brand as elevator_brand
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
    when v_wo.type in ('modernization','revision') then 'revizyon'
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
      coalesce(b.dist_km * 4, 60)
      + case b.status
          when 'available' then 0
          when 'break' then 15
          when 'en_route' then 25
          when 'on_site' then 35
          when 'busy' then 40
          else 45 end
      + b.open_jobs * 12
      + case when b.skill_match then 0 else 30 end
      + case when b.brand_match then -10 else 0 end
      + case when b.fresh_gps then 0 else 10 end
    , 2) as score,
    concat_ws(' · ',
      case when b.dist_km is not null then b.dist_km || ' km' else 'konum yok' end,
      case b.status
        when 'available' then 'bosta'
        when 'en_route' then 'yolda'
        when 'on_site' then 'sahada'
        when 'busy' then 'iste'
        when 'break' then 'molada'
        else b.status::text end,
      case when b.skill_match then 'yetkin' else 'yetkinlik yok' end,
      case when b.brand_match then 'marka uyumlu' else null end,
      b.open_jobs || ' acik is'
    ) as reason
  from base b
  order by score asc
  limit p_limit;
end $$;
