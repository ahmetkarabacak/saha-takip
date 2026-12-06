alter table public.work_order_photos alter column uploaded_by set default auth.uid();
