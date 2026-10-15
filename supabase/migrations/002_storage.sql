-- Storage для фото экскурсий
-- Выполнить после 001_init.sql (можно повторно)

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'excursion-images',
  'excursion-images',
  true,
  5242880, -- 5 MB
  array['image/jpeg', 'image/png', 'image/webp', 'image/gif']
)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "excursion_images_public_read" on storage.objects;
drop policy if exists "excursion_images_authenticated_insert" on storage.objects;
drop policy if exists "excursion_images_authenticated_update" on storage.objects;
drop policy if exists "excursion_images_authenticated_delete" on storage.objects;

-- Публичное чтение (visitor открывает URL из place_images)
create policy "excursion_images_public_read"
  on storage.objects for select
  to anon, authenticated
  using (bucket_id = 'excursion-images');

-- Путь: {userId}/{excursionId}/{file}
-- Писать/менять/удалять только свою папку userId
create policy "excursion_images_authenticated_insert"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'excursion-images'
    and (storage.foldername(name))[1] = (select auth.uid()::text)
  );

create policy "excursion_images_authenticated_update"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'excursion-images'
    and (storage.foldername(name))[1] = (select auth.uid()::text)
  )
  with check (
    bucket_id = 'excursion-images'
    and (storage.foldername(name))[1] = (select auth.uid()::text)
  );

create policy "excursion_images_authenticated_delete"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'excursion-images'
    and (storage.foldername(name))[1] = (select auth.uid()::text)
  );
