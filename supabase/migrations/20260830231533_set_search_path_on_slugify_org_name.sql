-- 0011 (function_search_path_mutable) uyarisi: slugify_org_name'de sabit search_path yoktu.
create or replace function public.slugify_org_name(p_name text)
returns text language plpgsql stable set search_path = public as $$
declare
  v_base text;
  v_slug text;
  v_n int := 1;
begin
  v_base := lower(trim(p_name));
  v_base := translate(v_base, 'çğıöşüÇĞİÖŞÜ', 'cgiosuCGIOSU');
  v_base := regexp_replace(v_base, '[^a-z0-9]+', '-', 'g');
  v_base := trim(both '-' from v_base);
  if v_base = '' then v_base := 'firma'; end if;

  v_slug := v_base;
  while exists (select 1 from public.organizations where slug = v_slug) loop
    v_n := v_n + 1;
    v_slug := v_base || '-' || v_n;
  end loop;
  return v_slug;
end $$;
