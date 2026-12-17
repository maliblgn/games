-- A room keeps the same two players for its whole life; leaving closes it.
create or replace function public.leave_room(p_room uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  update public.rooms set closed_at = now()
  where id = p_room and closed_at is null and auth.uid() in (host_id, guest_id);
end $$;

-- Raw score history is private; the leaderboard exposes only the best rows.
drop policy scores_read on public.scores;
create policy scores_read_own on public.scores for select to authenticated
  using (user_id = (select auth.uid()));
alter function public.leaderboard(text, text) security definer;

revoke select on public.profiles from authenticated;
grant select (id, username, avatar) on public.profiles to authenticated;

alter table public.profiles add constraint profiles_avatar_known
  check (avatar ~ '^(gamepad|ghost|rocket|cat|zap|crown)-(cyan|violet|lime|amber|rose|blue)$');

alter table public.match_reports add constraint match_reports_winner
  foreign key (winner_id) references public.profiles (id) on delete cascade;

-- Counting and reserving happen under one lock so parallel requests cannot share a slot.
create function public.take_signup_slot(p_ip_hash text) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  perform pg_advisory_xact_lock(hashtext('signup_attempts'));
  delete from public.signup_attempts where created_at < now() - interval '1 hour';
  if (select count(*) from public.signup_attempts where ip_hash = p_ip_hash) >= 8
     or (select count(*) from public.signup_attempts) >= 200 then
    return false;
  end if;
  insert into public.signup_attempts (ip_hash) values (p_ip_hash);
  return true;
end $$;
revoke execute on function public.take_signup_slot(text) from public, anon, authenticated;
grant execute on function public.take_signup_slot(text) to service_role;
