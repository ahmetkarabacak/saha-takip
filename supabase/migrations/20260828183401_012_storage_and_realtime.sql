-- STORAGE KOVALARI
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('wo-photos','wo-photos', false, 10485760, array['image/jpeg','image/png','image/webp','image/heic']),
  ('signatures','signatures', false, 2097152, array['image/png','image/jpeg','image/webp']),
  ('reports','reports', false, 20971520, array['application/pdf']),
  ('avatars','avatars', true, 2097152, array['image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;

-- Dosya yolu deseni: {organization_id}/{...}
create policy "org files read" on storage.objects for select to authenticated
  using (
    bucket_id in ('wo-photos','signatures','reports')
    and (storage.foldername(name))[1] = public.current_org_id()::text
  );

create policy "org files insert" on storage.objects for insert to authenticated
  with check (
    bucket_id in ('wo-photos','signatures','reports')
    and (storage.foldername(name))[1] = public.current_org_id()::text
  );

create policy "org files update" on storage.objects for update to authenticated
  using (
    bucket_id in ('wo-photos','signatures','reports')
    and (storage.foldername(name))[1] = public.current_org_id()::text
  );

create policy "org files delete" on storage.objects for delete to authenticated
  using (
    bucket_id in ('wo-photos','signatures','reports')
    and (storage.foldername(name))[1] = public.current_org_id()::text
    and public.is_manager()
  );

create policy "avatars public read" on storage.objects for select to public
  using (bucket_id = 'avatars');
create policy "avatars write" on storage.objects for insert to authenticated
  with check (bucket_id = 'avatars');

-- REALTIME: canli harita ve is emri akisi
alter publication supabase_realtime add table public.work_orders;
alter publication supabase_realtime add table public.technicians;
alter publication supabase_realtime add table public.work_order_events;
alter publication supabase_realtime add table public.work_order_photos;
alter publication supabase_realtime add table public.work_order_materials;
