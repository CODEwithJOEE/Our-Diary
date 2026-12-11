-- STEP 3: storage policies for the "memories" bucket. Independent of 02.
--
-- BEFORE RUNNING: Storage -> memories must show the "Public" badge. Public
-- buckets serve /object/public/... URLs without any policy, so photos keep
-- loading. The old "Anyone can view" policy only allowed anonymous people to
-- LIST every file name in the bucket.
--
-- A file is allowed when its first folder is your user id (new-entry photos)
-- or the id of a couple you belong to (Memories-page uploads).
begin;

drop policy if exists "Authenticated users can upload memories" on storage.objects;
create policy "Members can upload memories" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'memories'
    and (
      (storage.foldername(name))[1] = auth.uid()::text
      or exists (
        select 1 from public.couples c
        where c.id::text = (storage.foldername(name))[1]
          and (c.user_1 = auth.uid() or c.user_2 = auth.uid())
      )
    )
  );

-- Before: couple-folder files could never be deleted (only the user-id folder).
drop policy if exists "Users can delete their own memories" on storage.objects;
create policy "Members can delete memories" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'memories'
    and (
      (storage.foldername(name))[1] = auth.uid()::text
      or exists (
        select 1 from public.couples c
        where c.id::text = (storage.foldername(name))[1]
          and (c.user_1 = auth.uid() or c.user_2 = auth.uid())
      )
    )
  );

-- storage.remove() needs SELECT too, so keep a member-scoped one.
drop policy if exists "Anyone can view memories" on storage.objects;
create policy "Members can view memories" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'memories'
    and (
      (storage.foldername(name))[1] = auth.uid()::text
      or exists (
        select 1 from public.couples c
        where c.id::text = (storage.foldername(name))[1]
          and (c.user_1 = auth.uid() or c.user_2 = auth.uid())
      )
    )
  );

commit;
