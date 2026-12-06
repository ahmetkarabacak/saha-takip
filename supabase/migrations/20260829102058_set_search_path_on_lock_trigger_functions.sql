-- 0011 (function_search_path_mutable) uyarisini gidermek icin onceki migration'da
-- eklenen iki trigger fonksiyonuna sabit search_path ekleniyor.
create or replace function public.enforce_profiles_privileged_fields_lock()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if current_user <> 'authenticated'
     or public.current_role() = any (array['owner','admin']::public.user_role[]) then
    return new;
  end if;

  if new.role is distinct from old.role or new.organization_id is distinct from old.organization_id then
    raise exception 'Rol ve organizasyon bilgisi bu yoldan degistirilemez' using errcode = '42501';
  end if;

  return new;
end;
$$;

create or replace function public.enforce_wo_tech_update_lock()
returns trigger
language plpgsql
set search_path = public
as $$
declare
  v_allowed_keys text[] := array[
    'customer_signature_path',
    'customer_signature_name',
    'customer_signature_title',
    'signed_at',
    'updated_at'
  ];
begin
  if current_user <> 'authenticated' or public.is_manager() then
    return new;
  end if;

  if (to_jsonb(old) - v_allowed_keys) is distinct from (to_jsonb(new) - v_allowed_keys) then
    raise exception 'Bu alanlari dogrudan guncelleme yetkiniz yok; wo_action() kullanin' using errcode = '42501';
  end if;

  return new;
end;
$$;
