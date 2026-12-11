-- STEP 2: tighten Row Level Security on the app tables.
-- Run AFTER script 01 and AFTER the new app code (which calls join_couple)
-- is deployed. Wrapped in a transaction: if anything fails, nothing changes.
begin;

-- ---------------------------------------------------------------
-- couples
-- Before: anyone (even logged out) could READ every unclaimed couple (and its
-- invite code) and UPDATE any column of it. Joining now goes through
-- join_couple() only.
-- ---------------------------------------------------------------
drop policy if exists "Users can view their own couple row" on public.couples;
create policy "Members can view their couple row" on public.couples
  for select to authenticated
  using (auth.uid() = user_1 or auth.uid() = user_2);

drop policy if exists "Users can update to join a couple" on public.couples;

drop policy if exists "Allow partners to update couple space" on public.couples;
create policy "Allow partners to update couple space" on public.couples
  for update to authenticated
  using (auth.uid() = user_1 or auth.uid() = user_2)
  with check (auth.uid() = user_1 or auth.uid() = user_2);

alter policy "Users can create a couple row" on public.couples to authenticated;

-- Partners may edit settings/status, but never who owns the space.
create or replace function public.couples_protect_identity()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  -- Dashboard / SQL editor (no JWT). Anonymous clients cannot reach here
  -- because RLS already rejects their UPDATE.
  if auth.uid() is null then
    return new;
  end if;

  if new.user_1 is distinct from old.user_1
     or new.invite_code is distinct from old.invite_code then
    raise exception 'user_1 and invite_code cannot be changed';
  end if;

  if new.user_2 is distinct from old.user_2 then
    if old.user_2 is not null or new.user_2 is distinct from auth.uid() then
      raise exception 'user_2 can only be set once, by the user joining';
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists couples_protect_identity on public.couples;
create trigger couples_protect_identity
  before update on public.couples
  for each row execute function public.couples_protect_identity();

-- ---------------------------------------------------------------
-- comments
-- Before: SELECT was `true` for everyone (all comments of all couples were
-- public) and anyone could comment on any entry.
-- ---------------------------------------------------------------
drop policy if exists "Users can view comments" on public.comments;
create policy "Couple members can view comments" on public.comments
  for select to authenticated
  using (
    exists (
      select 1
      from public.entries e
      join public.couples c on c.id = e.couple_id
      where e.id = comments.entry_id
        and (c.user_1 = auth.uid() or c.user_2 = auth.uid())
    )
  );

drop policy if exists "Users can insert their own comments" on public.comments;
create policy "Couple members can insert comments" on public.comments
  for insert to authenticated
  with check (
    auth.uid() = user_id
    and exists (
      select 1
      from public.entries e
      join public.couples c on c.id = e.couple_id
      where e.id = comments.entry_id
        and (c.user_1 = auth.uid() or c.user_2 = auth.uid())
    )
  );

drop policy if exists "Users can update their own comments" on public.comments;
create policy "Users can update their own comments" on public.comments
  for update to authenticated
  using (auth.uid() = user_id)
  with check (
    auth.uid() = user_id
    and exists (
      select 1
      from public.entries e
      join public.couples c on c.id = e.couple_id
      where e.id = comments.entry_id
        and (c.user_1 = auth.uid() or c.user_2 = auth.uid())
    )
  );

alter policy "Users can delete their own comments" on public.comments to authenticated;

-- ---------------------------------------------------------------
-- entries
-- Before: you could UPDATE your own entry and set couple_id to ANY couple,
-- i.e. push content into someone else's diary.
-- ---------------------------------------------------------------
drop policy if exists "Users can update their own entries" on public.entries;
create policy "Users can update their own entries" on public.entries
  for update to authenticated
  using (auth.uid() = user_id)
  with check (
    auth.uid() = user_id
    and exists (
      select 1 from public.couples c
      where c.id = entries.couple_id
        and (c.user_1 = auth.uid() or c.user_2 = auth.uid())
    )
  );

alter policy "Users can delete their own entries" on public.entries to authenticated;
alter policy "Couple members can view entries" on public.entries to authenticated;

-- ---------------------------------------------------------------
-- events
-- The "own events" policies let you move an event into another couple's
-- calendar (no check on couple_id). The "Couple members ..." policies already
-- cover every legitimate case, so the loose ones are dropped.
-- ---------------------------------------------------------------
drop policy if exists "Users can update their own events" on public.events;
drop policy if exists "Users can delete their own events" on public.events;

alter policy "Couple members can delete events" on public.events to authenticated;
alter policy "Couple members can insert events" on public.events to authenticated;
alter policy "Couple members can view events" on public.events to authenticated;
alter policy "Couple members can update events" on public.events to authenticated;

-- ---------------------------------------------------------------
-- push_subscriptions (push notifications were removed from the app)
-- ---------------------------------------------------------------
alter policy "Users can manage their own push subscription" on public.push_subscriptions to authenticated;

commit;

-- OPTIONAL (run separately). Stops one person from owning several couple rows,
-- which would make the app's "which couple am I in?" lookup ambiguous.
-- First check for duplicates; both queries must return 0 rows:
--   select user_1 from public.couples group by user_1 having count(*) > 1;
--   select user_2 from public.couples where user_2 is not null group by user_2 having count(*) > 1;
-- then:
--   create unique index if not exists couples_user_1_unique on public.couples (user_1);
--   create unique index if not exists couples_user_2_unique on public.couples (user_2) where user_2 is not null;
