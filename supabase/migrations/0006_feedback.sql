-- What players say after a run. A note carries no name, no account and no time, only the day.
-- The id is random: a counter would give away the order in which notes came in.
create table public.feedback (
  id uuid primary key default gen_random_uuid(),
  day date not null,
  game text not null,
  mood smallint not null check (mood between 1 and 3),
  note text not null default '' check (length(note) <= 300),
  act integer not null default 1,
  touch boolean not null default false,
  member boolean not null default false,
  done boolean not null default false
);
create index feedback_day on public.feedback (day, member);
create index feedback_open on public.feedback (done, day desc);

-- The people who may read the notes. Rows are added by hand in the database.
create table public.staff (user_id uuid primary key references public.profiles (id) on delete cascade);

alter table public.feedback enable row level security;
alter table public.staff enable row level security;
revoke all on public.feedback, public.staff from anon, authenticated;

create function public.is_staff() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.staff where user_id = auth.uid())
$$;

create function public.send_feedback(p_game text, p_mood integer, p_note text, p_act integer, p_touch boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare
  today date := (now() at time zone 'Europe/Istanbul')::date;
  is_member boolean := auth.uid() is not null;
begin
  if p_mood is null or p_mood not between 1 and 3 then raise exception 'invalid mood'; end if;
  if length(coalesce(p_note, '')) > 300 then raise exception 'too long'; end if;
  if p_game is null or not (p_game in ('glitch-matrix', 'tug-of-type', 'neon-sumo', 'lazer-hokeyi', 'quick-draw', 'duvar-duellosu', 'dort-tas', 'kutu-kapmaca', 'cevir')
    or exists (select 1 from public.game_limits where game = p_game)) then raise exception 'unknown game'; end if;
  -- Notes cannot be traced to a sender, so the day itself has a limit. Members have their own
  -- share: a flood from outside never silences them.
  perform pg_advisory_xact_lock(hashtext('feedback:' || is_member));
  if (select count(*) from public.feedback where day = today and member = is_member) >= 300 then raise exception 'full'; end if;
  insert into public.feedback (day, game, mood, note, act, touch, member)
  values (today, p_game, p_mood, trim(coalesce(p_note, '')), least(greatest(coalesce(p_act, 1), 1), 99), coalesce(p_touch, false), is_member);
end $$;

create function public.read_feedback(p_done boolean)
returns table (id uuid, day date, game text, mood smallint, note text, act integer, touch boolean, done boolean)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_staff() then raise exception 'not allowed'; end if;
  return query select f.id, f.day, f.game, f.mood, f.note, f.act, f.touch, f.done
    from public.feedback f where f.done = coalesce(p_done, false) order by f.day desc, f.id limit 1000;
end $$;

create function public.mark_feedback(p_id uuid, p_done boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_staff() then raise exception 'not allowed'; end if;
  update public.feedback set done = coalesce(p_done, true) where id = p_id;
end $$;

revoke execute on function public.is_staff(), public.send_feedback(text, integer, text, integer, boolean),
  public.read_feedback(boolean), public.mark_feedback(uuid, boolean) from public, anon, authenticated;
grant execute on function public.is_staff(), public.read_feedback(boolean), public.mark_feedback(uuid, boolean) to authenticated;
grant execute on function public.send_feedback(text, integer, text, integer, boolean) to anon, authenticated;
