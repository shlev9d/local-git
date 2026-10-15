-- Storage для фото экскурсий
-- Выполнить после 001_init.sql

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'excursion-images',
  'excursion-images',
  true,
  5242880, -- 5 MB
  array['image/jpeg', 'image/png', 'image/webp', 'image/gif']
)
on conflict (id) do nothing;

-- Публичное чтение
create policy "excursion_images_public_read"
  on storage.objects for select
  to anon, authenticated
  using (bucket_id = 'excursion-images');

-- Загрузка / замена / удаление — только кабинет
create policy "excursion_images_authenticated_insert"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'excursion-images');

create policy "excursion_images_authenticated_update"
  on storage.objects for update
  to authenticated
  using (bucket_id = 'excursion-images')
  with check (bucket_id = 'excursion-images');

create policy "excursion_images_authenticated_delete"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'excursion-images');
