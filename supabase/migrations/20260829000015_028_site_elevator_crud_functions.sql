-- BINA EKLE: konum PostGIS point olarak guvenli sekilde set edilir
create or replace function public.create_site(
  p_customer_id uuid, p_name text, p_address text,
  p_city text default null, p_district text default null, p_postal_code text default null,
  p_lat double precision default null, p_lng double precision default null,
  p_building_type text default null, p_floor_count int default null,
  p_entrance_code text default null, p_key_note text default null,
  p_parking_note text default null, p_access_note text default null,
  p_contact_name text default null, p_contact_phone text default null
) returns public.sites language plpgsql security definer set search_path = public, extensions as $$
declare
  v_org uuid := public.current_org_id();
  v_row public.sites;
begin
  if v_org is null or not public.is_manager() then
    raise exception 'Bu islem icin yetkiniz yok' using errcode = '42501';
  end if;
  if not exists (select 1 from public.customers where id = p_customer_id and organization_id = v_org) then
    raise exception 'Musteri bulunamadi' using errcode = '42501';
  end if;

  insert into public.sites (
    organization_id, customer_id, name, address, city, district, postal_code,
    location, building_type, floor_count, entrance_code, key_note, parking_note,
    access_note, contact_name, contact_phone
  ) values (
    v_org, p_customer_id, p_name, p_address, p_city, p_district, p_postal_code,
    case when p_lat is not null and p_lng is not null
         then st_setsrid(st_makepoint(p_lng, p_lat), 4326)::extensions.geography end,
    p_building_type, p_floor_count, p_entrance_code, p_key_note, p_parking_note,
    p_access_note, p_contact_name, p_contact_phone
  ) returning * into v_row;

  return v_row;
end $$;

-- BINA GUNCELLE
create or replace function public.update_site(
  p_site_id uuid, p_name text, p_address text,
  p_city text default null, p_district text default null, p_postal_code text default null,
  p_lat double precision default null, p_lng double precision default null,
  p_building_type text default null, p_floor_count int default null,
  p_entrance_code text default null, p_key_note text default null,
  p_parking_note text default null, p_access_note text default null,
  p_contact_name text default null, p_contact_phone text default null
) returns public.sites language plpgsql security definer set search_path = public, extensions as $$
declare
  v_org uuid := public.current_org_id();
  v_row public.sites;
begin
  if v_org is null or not public.is_manager() then
    raise exception 'Bu islem icin yetkiniz yok' using errcode = '42501';
  end if;

  update public.sites
  set name = p_name, address = p_address, city = p_city, district = p_district,
      postal_code = p_postal_code,
      location = case when p_lat is not null and p_lng is not null
                      then st_setsrid(st_makepoint(p_lng, p_lat), 4326)::extensions.geography
                      else location end,
      building_type = p_building_type, floor_count = p_floor_count,
      entrance_code = p_entrance_code, key_note = p_key_note, parking_note = p_parking_note,
      access_note = p_access_note, contact_name = p_contact_name, contact_phone = p_contact_phone
  where id = p_site_id and organization_id = v_org
  returning * into v_row;

  if v_row is null then raise exception 'Bina bulunamadi' using errcode = '42501'; end if;
  return v_row;
end $$;

revoke all on function public.create_site(uuid,text,text,text,text,text,double precision,double precision,text,int,text,text,text,text,text,text) from public, anon;
grant execute on function public.create_site(uuid,text,text,text,text,text,double precision,double precision,text,int,text,text,text,text,text,text) to authenticated;
revoke all on function public.update_site(uuid,text,text,text,text,text,double precision,double precision,text,int,text,text,text,text,text,text) from public, anon;
grant execute on function public.update_site(uuid,text,text,text,text,text,double precision,double precision,text,int,text,text,text,text,text,text) to authenticated;
