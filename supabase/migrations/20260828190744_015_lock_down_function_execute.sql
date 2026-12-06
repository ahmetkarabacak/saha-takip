-- set_updated_at icin sabit search_path
create or replace function public.set_updated_at()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  new.updated_at = now();
  return new;
end $$;

-- Tum public fonksiyonlarda anon (giris yapmamis) yurutmeyi kapat,
-- sadece oturum acmis kullanicilara izin ver.
do $$
declare r record;
begin
  for r in
    select p.oid::regprocedure as sig
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and p.prokind = 'f'
  loop
    execute format('revoke all on function %s from public, anon', r.sig);
    execute format('grant execute on function %s to authenticated, service_role', r.sig);
  end loop;
end $$;

-- Ic kullanim: stok deltasi ve sayac disaridan cagrilmamali
revoke execute on function public.apply_stock_delta(uuid, uuid, uuid, numeric) from authenticated;
revoke execute on function public.next_wo_number(uuid) from authenticated;

-- Tetikleyici fonksiyonlarinin API'den cagrilmasina gerek yok
do $$
declare r record;
begin
  for r in
    select p.oid::regprocedure as sig
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    join pg_type t on t.oid = p.prorettype
    where n.nspname = 'public' and t.typname = 'trigger'
  loop
    execute format('revoke all on function %s from authenticated', r.sig);
  end loop;
end $$;
