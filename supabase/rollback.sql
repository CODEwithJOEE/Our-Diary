-- ROLLBACK: restores the policies exactly as they were before 02 and 03.
-- (The join_couple function from 01 is harmless and can stay.)
begin;

drop trigger if exists couples_protect_identity on public.couples;
drop function if exists public.couples_protect_identity();

-- couples
drop policy if exists "Members can view their couple row" on public.couples;
create policy "Users can view their own couple row" on public.couples for select to public
  using ((auth.uid() = user_1) or (auth.uid() = user_2) or (user_2 is null));
drop policy if exists "Allow partners to update couple space" on public.couples;
create policy "Allow partners to update couple space" on public.couples for update to public
  using ((auth.uid() = user_1) or (auth.uid() = user_2));
drop policy if exists "Users can update to join a couple" on public.couples;
create policy "Users can update to join a couple" on public.couples for update to public
  using ((user_2 is null) or (auth.uid() = user_2));
alter policy "Users can create a couple row" on public.couples to public;

-- comments
drop policy if exists "Couple members can view comments" on public.comments;
create policy "Users can view comments" on public.comments for select to public using (true);
drop policy if exists "Couple members can insert comments" on public.comments;
create policy "Users can insert their own comments" on public.comments for insert to public
  with check (auth.uid() = user_id);
drop policy if exists "Users can update their own comments" on public.comments;
create policy "Users can update their own comments" on public.comments for update to public
  using (auth.uid() = user_id);
alter policy "Users can delete their own comments" on public.comments to public;

-- entries
drop policy if exists "Users can update their own entries" on public.entries;
create policy "Users can update their own entries" on public.entries for update to public
  using (auth.uid() = user_id);
alter policy "Users can delete their own entries" on public.entries to public;
alter policy "Couple members can view entries" on public.entries to public;

-- events
create policy "Users can update their own events" on public.events for update to public
  using (auth.uid() = user_id);
create policy "Users can delete their own events" on public.events for delete to public
  using (auth.uid() = user_id);
alter policy "Couple members can delete events" on public.events to public;
alter policy "Couple members can insert events" on public.events to public;
alter policy "Couple members can view events" on public.events to public;
alter policy "Couple members can update events" on public.events to public;

alter policy "Users can manage their own push subscription" on public.push_subscriptions to public;

-- storage
drop policy if exists "Members can upload memories" on storage.objects;
create policy "Authenticated users can upload memories" on storage.objects for insert to authenticated
  with check (bucket_id = 'memories');
drop policy if exists "Members can delete memories" on storage.objects;
create policy "Users can delete their own memories" on storage.objects for delete to authenticated
  using ((bucket_id = 'memories') and ((storage.foldername(name))[1] = (auth.uid())::text));
drop policy if exists "Members can view memories" on storage.objects;
create policy "Anyone can view memories" on storage.objects for select to public
  using (bucket_id = 'memories');

commit;
