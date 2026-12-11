-- STEP 1 (safe, additive): function used to join a couple with an invite code.
-- Run this BEFORE deploying the new app code and BEFORE script 02.
begin;

create or replace function public.join_couple(p_code text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_couple_id uuid;
begin
  if v_uid is null then
    raise exception 'not_authenticated';
  end if;

  if exists (
    select 1 from public.couples c
    where c.user_1 = v_uid or c.user_2 = v_uid
  ) then
    raise exception 'already_in_couple';
  end if;

  -- Atomic claim: only an unclaimed couple that is not yours can match.
  update public.couples c
     set user_2 = v_uid
   where c.invite_code = upper(trim(p_code))
     and c.user_2 is null
     and c.user_1 <> v_uid
  returning c.id into v_couple_id;

  if v_couple_id is null then
    raise exception 'invalid_or_used_code';
  end if;

  return v_couple_id;
end;
$$;

revoke all on function public.join_couple(text) from public, anon;
grant execute on function public.join_couple(text) to authenticated;

commit;
