-- Guvenlik duzeltmesi: profiles_update_self politikasinda WITH CHECK olmadigi icin
-- herhangi bir kullanici kendi role/organization_id alanini degistirip yetki
-- yukseltebiliyordu (owner olma + baska organizasyona gecis). profiles_manage
-- politikasi zaten owner/admin icin role ve organization_id degisikligini
-- (kendi organizasyonlariyla sinirli olarak) yonetiyor; bu trigger sadece
-- owner/admin OLMAYAN kullanicilarin bu iki alani self-update yoluyla
-- degistirmesini engelliyor. Guvenilir sunucu-ici cagrilar (SECURITY DEFINER
-- fonksiyonlar, current_user <> 'authenticated') etkilenmez.
create or replace function public.enforce_profiles_privileged_fields_lock()
returns trigger
language plpgsql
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

drop trigger if exists trg_profiles_lock_privileged_fields on public.profiles;
create trigger trg_profiles_lock_privileged_fields
before update on public.profiles
for each row
execute function public.enforce_profiles_privileged_fields_lock();

-- Guvenlik duzeltmesi: wo_tech_update politikasi teknisyene atanmis is emrinde
-- TUM kolonlari serbestce guncelleme izni veriyordu (RLS sadece satir sahipligini
-- kontrol ediyor, kolon kisitlamiyor). Bu, wo_action() fonksiyonunun uyguladigi
-- durum makinesini (status, fatura tutarlari, SLA, imza alanlari) atlayarak
-- sahte tamamlama / fatura sahteciligine izin veriyordu. Bu trigger, dogrudan
-- istemci cagrisiyla (authenticated rolu, is_manager degil) yapilan
-- guncellemelerde sadece offline imza senkronizasyonunun (lib/offline/sync.ts)
-- kullandigi imza alanlarina izin veriyor; geri kalan her sey degismeye
-- calisirsa istek reddediliyor. Yoneticiler (wo_manager_write) ve wo_action()
-- gibi SECURITY DEFINER fonksiyonlarin ic guncellemeleri (current_user <>
-- 'authenticated') bu kisitlamadan etkilenmez.
create or replace function public.enforce_wo_tech_update_lock()
returns trigger
language plpgsql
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

drop trigger if exists trg_wo_tech_update_lock on public.work_orders;
create trigger trg_wo_tech_update_lock
before update on public.work_orders
for each row
execute function public.enforce_wo_tech_update_lock();
