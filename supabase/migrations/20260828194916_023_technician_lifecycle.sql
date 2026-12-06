-- TEKNISYEN EKLEME: teknisyen kaydi + arac stogu + davet kodu tek islemde
create or replace function public.create_technician_invite(
  p_full_name text,
  p_phone text default null,
  p_email text default null,
  p_employee_code text default null,
  p_skills text[] default '{}',
  p_brands text[] default '{}',
  p_vehicle_plate text default null,
  p_role public.user_role default 'technician',
  p_certifications jsonb default '[]'::jsonb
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

  -- Saha personeli ise teknisyen kaydi ve arac stogu acilir
  if p_role = 'technician' then
    insert into public.technicians (
      organization_id, full_name, phone, employee_code, skills, brands,
      vehicle_plate, certifications, status, is_active
    ) values (
      v_org, p_full_name, p_phone, nullif(trim(coalesce(p_employee_code,'')), ''),
      p_skills, p_brands, p_vehicle_plate, p_certifications, 'offline', true
    ) returning id into v_tech;

    -- Arac stogu olmadan kullanilan malzeme hicbir yerden dusmez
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

-- CIKARMA: pasife al, sahadan cikar, acik isleri devret
create or replace function public.deactivate_technician(
  p_technician_id uuid,
  p_reassign_to uuid default null
) returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_org uuid := public.current_org_id();
  v_tech record;
  v_moved int := 0;
  v_pooled int := 0;
begin
  if v_org is null or public.current_role() not in ('owner','admin') then
    raise exception 'Bu islem icin yetkiniz yok' using errcode = '42501';
  end if;

  select * into v_tech from public.technicians
  where id = p_technician_id and organization_id = v_org;
  if v_tech is null then raise exception 'Teknisyen bulunamadi' using errcode = '42501'; end if;

  if p_reassign_to is not null then
    if not exists (select 1 from public.technicians
                   where id = p_reassign_to and organization_id = v_org and is_active) then
      raise exception 'Devredilecek teknisyen bulunamadi' using errcode = '42501';
    end if;
    -- Isler devredilir; is akisi basa doner ki yeni kisi kabul edip yola ciksin
    update public.work_orders
    set assigned_technician_id = p_reassign_to,
        assigned_at = now(),
        assigned_by = auth.uid(),
        assignment_method = 'manual',
        assignment_reason = v_tech.full_name || ' pasife alindi, is devredildi',
        status = 'assigned',
        accepted_at = null, en_route_at = null
    where assigned_technician_id = p_technician_id
      and status in ('assigned','accepted','en_route','on_site','in_progress','awaiting_parts','awaiting_photo');
    get diagnostics v_moved = row_count;
  else
    -- Devir yoksa isler havuza dusurulur, sahipsiz kalmaz
    update public.work_orders
    set assigned_technician_id = null, assigned_at = null, assignment_method = null,
        assignment_reason = v_tech.full_name || ' pasife alindi, is havuza dondu',
        status = 'pending', accepted_at = null, en_route_at = null
    where assigned_technician_id = p_technician_id
      and status in ('assigned','accepted','en_route','on_site','in_progress','awaiting_parts','awaiting_photo');
    get diagnostics v_pooled = row_count;
  end if;

  update public.technicians
  set is_active = false, status = 'offline'
  where id = p_technician_id;

  -- Girisi kapat
  if v_tech.profile_id is not null then
    update public.profiles set is_active = false where id = v_tech.profile_id;
  end if;

  -- Kullanilmamis davetini iptal et
  update public.invitations
  set revoked_at = now()
  where technician_id = p_technician_id and used_at is null and revoked_at is null;

  return jsonb_build_object('devredilen', v_moved, 'havuza_dusen', v_pooled,
                            'teknisyen', v_tech.full_name);
end $$;

-- GERI ALMA
create or replace function public.reactivate_technician(p_technician_id uuid)
returns void language plpgsql security definer set search_path = public as $$
declare
  v_org uuid := public.current_org_id();
  v_profile uuid;
begin
  if v_org is null or public.current_role() not in ('owner','admin') then
    raise exception 'Bu islem icin yetkiniz yok' using errcode = '42501';
  end if;

  update public.technicians set is_active = true, status = 'offline'
  where id = p_technician_id and organization_id = v_org
  returning profile_id into v_profile;

  if v_profile is not null then
    update public.profiles set is_active = true where id = v_profile;
  end if;
end $$;

revoke all on function public.create_technician_invite(text,text,text,text,text[],text[],text,public.user_role,jsonb) from public, anon;
grant execute on function public.create_technician_invite(text,text,text,text,text[],text[],text,public.user_role,jsonb) to authenticated;
revoke all on function public.deactivate_technician(uuid, uuid) from public, anon;
grant execute on function public.deactivate_technician(uuid, uuid) to authenticated;
revoke all on function public.reactivate_technician(uuid) from public, anon;
grant execute on function public.reactivate_technician(uuid) to authenticated;
