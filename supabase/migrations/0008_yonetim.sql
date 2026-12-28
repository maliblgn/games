-- The owner's panel: what happens on the site, who is here, suspended accounts, and a table of
-- overall points. Address, place and device model are never written down.

-- Runs and matches wait until the copy below is done, so none is written twice. One that is already
-- waiting goes on with the old function and leaves no line, so this belongs in a quiet hour. The
-- order is the one the functions use themselves, which keeps this file out of a deadlock.
lock table public.rooms, public.salon, public.scores, public.matches, public.achievements in exclusive mode;

alter table public.profiles add column suspended_at timestamptz;
create index profiles_suspended on public.profiles (id) where suspended_at is not null;
-- Which programme a run belonged to; needed to rebuild a day's result from the runs that are left.
alter table public.scores add column daily date;

create table public.activity (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles (id) on delete cascade,
  at timestamptz not null default now(),
  kind text not null check (kind in ('kayit', 'giris', 'oyun', 'tur', 'oda', 'mac', 'basarim')),
  game text,
  value integer,
  detail jsonb not null default '{}',
  touch boolean
);
create index activity_user on public.activity (user_id, at);
create index activity_at on public.activity (at);
create index activity_rival on public.activity ((detail ->> 'rival')) where detail ? 'rival';

create table public.presence (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  seen_at timestamptz not null,
  place text not null,
  touch boolean
);
create index presence_seen on public.presence (seen_at desc);

-- Names are kept as text: a record outlives the account it is about.
create table public.admin_log (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  actor text not null,
  action text not null,
  target text,
  detail jsonb not null default '{}'
);

create table public.announcements (
  id bigint generated always as identity primary key,
  text text not null check (length(text) between 1 and 200),
  until timestamptz,
  created_at timestamptz not null default now()
);

create table public.weekly_stars (
  week date primary key,
  user_id uuid not null references public.profiles (id) on delete cascade,
  earned integer not null
);
create index weekly_stars_user on public.weekly_stars (user_id);

-- Wrong passwords given to the "yonetim" Edge Function.
create table public.admin_attempts (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now()
);
create index admin_attempts_user on public.admin_attempts (user_id, created_at);

create index matches_game on public.matches (game, created_at);
create index matches_at on public.matches (created_at);

alter table public.activity enable row level security;
alter table public.presence enable row level security;
alter table public.admin_log enable row level security;
alter table public.announcements enable row level security;
alter table public.weekly_stars enable row level security;
alter table public.admin_attempts enable row level security;
revoke all on public.activity, public.presence, public.admin_log, public.announcements, public.weekly_stars,
  public.admin_attempts from anon, authenticated;

-- Who is calling -----------------------------------------------------------------------------

-- A token stays valid for up to an hour after a suspension, so the functions ask here as well.
create function public.member() returns uuid
language plpgsql stable security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  if exists (select 1 from public.profiles where id = auth.uid() and suspended_at is not null) then raise exception 'suspended'; end if;
  return auth.uid();
end $$;

create function public.not_suspended() returns boolean
language sql stable security definer set search_path = '' as $$
  select not exists (select 1 from public.profiles where id = auth.uid() and suspended_at is not null)
$$;
drop policy profiles_update_own on public.profiles;
create policy profiles_update_own on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()) and (select public.not_suspended()));

create function public.is_duel(p_game text) returns boolean
language sql immutable set search_path = '' as $$
  select coalesce(p_game in ('tug-of-type', 'neon-sumo', 'lazer-hokeyi', 'quick-draw', 'duvar-duellosu', 'dort-tas', 'kutu-kapmaca', 'cevir'), false)
$$;

-- Activity -----------------------------------------------------------------------------------

-- A game must never fail because of its record: past the daily limit, or on any error, the line is
-- dropped. Moving between pages has a smaller share, so it cannot push out the runs of the same day.
create function public.log_activity(p_user uuid, p_kind text, p_game text, p_value integer, p_detail jsonb) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if p_user is null or (select count(*) from (select 1 from public.activity
      where user_id = p_user and at >= public.salon_today()::timestamp at time zone 'Europe/Istanbul' limit 500) x) >= 500 then return; end if;
  if p_kind in ('giris', 'oyun') and (select count(*) from public.activity where user_id = p_user and kind in ('giris', 'oyun')
      and at >= public.salon_today()::timestamp at time zone 'Europe/Istanbul') >= 200 then return; end if;
  begin
    insert into public.activity (user_id, kind, game, value, detail, touch)
    values (p_user, p_kind, p_game, p_value, p_detail, (select touch from public.presence where user_id = p_user));
  exception when others then raise warning 'activity: %', sqlerrm;
  end;
end $$;

-- A rival is kept by id and named when read, so a new name or a deleted account is respected.
create function public.note_row() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_table_name = 'profiles' then
    perform public.log_activity(new.id, 'kayit', null, null, '{}');
  elsif tg_table_name = 'achievements' then
    perform public.log_activity(new.user_id, 'basarim', case when new.id like '%:%' then split_part(new.id, ':', 1) end, null, jsonb_build_object('id', new.id));
  else
    perform public.log_activity(new.winner_id, 'mac', new.game, null, jsonb_build_object('won', true, 'rival', new.loser_id));
    perform public.log_activity(new.loser_id, 'mac', new.game, null, jsonb_build_object('won', false, 'rival', new.winner_id));
  end if;
  return null;
end $$;
create trigger profiles_note after insert on public.profiles for each row execute function public.note_row();
create trigger achievements_note after insert on public.achievements for each row execute function public.note_row();
create trigger matches_note after insert on public.matches for each row execute function public.note_row();

create function public.forget_rival() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update public.activity set detail = detail - 'rival' where detail ? 'rival' and detail ->> 'rival' = old.id::text;
  return null;
end $$;
create trigger profiles_forget after delete on public.profiles for each row execute function public.forget_rival();

-- Act and device are in the lines above as well, with a name and a time: kept on a note, they would
-- point at its writer. The signature stays for pages that are still open.
create or replace function public.send_feedback(p_game text, p_mood integer, p_note text, p_act integer, p_touch boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare
  today date := (now() at time zone 'Europe/Istanbul')::date;
  is_member boolean := auth.uid() is not null;
begin
  if p_mood is null or p_mood not between 1 and 3 then raise exception 'invalid mood'; end if;
  if length(coalesce(p_note, '')) > 300 then raise exception 'too long'; end if;
  if p_game is null or not (p_game in ('glitch-matrix', 'tug-of-type', 'neon-sumo', 'lazer-hokeyi', 'quick-draw', 'duvar-duellosu', 'dort-tas', 'kutu-kapmaca', 'cevir')
    or exists (select 1 from public.game_limits where game = p_game)) then raise exception 'unknown game'; end if;
  perform pg_advisory_xact_lock(hashtext('feedback:' || is_member));
  if (select count(*) from public.feedback where day = today and member = is_member) >= 300 then raise exception 'full'; end if;
  insert into public.feedback (day, game, mood, note, member) values (today, p_game, p_mood, trim(coalesce(p_note, '')), is_member);
end $$;

-- The week instead of the day, for the same reason.
create or replace function public.read_feedback(p_done boolean)
returns table (id uuid, day date, game text, mood smallint, note text, act integer, touch boolean, done boolean)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_staff() then raise exception 'not allowed'; end if;
  return query select f.id, date_trunc('week', f.day::timestamp)::date, f.game, f.mood, f.note, 1, false, f.done
    from public.feedback f where f.done = coalesce(p_done, false) order by 2 desc, f.id limit 1000;
end $$;

-- Ids follow time, because the panel pages by id.
insert into public.activity (user_id, at, kind, game, value, detail)
select user_id, at, kind, game, value, detail from (
  select id as user_id, created_at as at, 'kayit' as kind, null as game, null::integer as value, '{}'::jsonb as detail, 0 as step from public.profiles
  union all select user_id, created_at, 'tur', game, score, '{}', 1 from public.scores
  union all select winner_id, created_at, 'mac', game, null, jsonb_build_object('won', true, 'rival', loser_id), 2 from public.matches where winner_id is not null
  union all select loser_id, created_at, 'mac', game, null, jsonb_build_object('won', false, 'rival', winner_id), 2 from public.matches where loser_id is not null
  union all select user_id, created_at, 'basarim', case when id like '%:%' then split_part(id, ':', 1) end, null, jsonb_build_object('id', id), 3 from public.achievements
) past order by at, step, user_id;

insert into public.presence (user_id, seen_at, place) select user_id, max(at), 'ana' from public.activity group by user_id;

create function public.seen(p_place text, p_touch boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := public.member();
  last public.presence;
  is_game boolean := public.is_duel(p_place) or coalesce(p_place = 'glitch-matrix', false)
    or exists (select 1 from public.game_limits where game = p_place and game not like 'glitch-matrix-%');
  spot text := case when is_game or p_place in ('siralama', 'program', 'profil', 'yonetim') then p_place else 'ana' end;
  fresh boolean;
begin
  insert into public.presence (user_id, seen_at, place) values (me, '-infinity', 'ana') on conflict do nothing;
  select * into last from public.presence where user_id = me for update;
  -- A change of place gets through sooner, so a game opened right after arriving is not lost.
  if last.seen_at > now() - (case when last.place = spot then interval '10 seconds' else interval '1 second' end) then return; end if;
  fresh := last.seen_at < now() - interval '30 minutes';
  update public.presence set seen_at = now(), place = spot, touch = coalesce(p_touch, touch) where user_id = me;
  if fresh then perform public.log_activity(me, 'giris', null, null, '{}'); end if;
  if is_game and (fresh or last.place <> spot) then perform public.log_activity(me, 'oyun', spot, null, '{}'); end if;
end $$;

-- Tables of players --------------------------------------------------------------------------

-- Every ranking comes from here, so places, ties and hidden accounts follow one rule.
-- p_kind: 'puan', 'hafta', 'duello', or 'oyun' for a single game with a period and a circle.
-- Only the branches of the asked kind run: the plan is made for each call, with its arguments known.
-- Glitch Matrix is not in the daily pool: its goal of 5 levels gives the 15 below.
create function public.board(p_kind text, p_game text, p_period text, p_following boolean)
returns table (place bigint, line bigint, user_id uuid, value integer, games integer)
language plpgsql stable security definer set search_path = '' set plan_cache_mode = 'force_custom_plan' as $$
#variable_conflict use_column
begin
  return query
  with span as (
    select case when p_period in ('day', 'week') then date_trunc(p_period, now() at time zone 'Europe/Istanbul') at time zone 'Europe/Istanbul'
      else '-infinity'::timestamptz end as since
  ), points as (
    select b.user_id, b.reached_at, round(1000.0 * b.score / (b.score + 3 * d.goal))::integer as value
    from public.best_scores b join public.daily_pool d on d.game = b.game where p_kind = 'puan'
    union all
    select g.user_id, g.reached_at, round(1000.0 * g.score / (g.score + 15))::integer from (
      select distinct on (b.user_id) b.user_id, b.reached_at, b.score from public.best_scores b
      where p_kind = 'puan' and b.game in ('glitch-matrix-classic', 'glitch-matrix-ordered')
      order by b.user_id, b.score desc, b.reached_at) g
  ), found as (
    select p.user_id, sum(p.value)::integer as value, count(*) filter (where p.value > 0)::integer as games, max(p.reached_at) as at
    from points p group by p.user_id
    union all
    select t.user_id, sum(t.earned)::integer, null, null from public.ticket_days t
    where p_kind = 'hafta' and t.day >= date_trunc('week', public.salon_today()::timestamp)::date group by t.user_id
    union all
    select m.winner_id, count(*)::integer, null, max(m.created_at) from public.matches m
    where (p_kind = 'duello' or (p_kind = 'oyun' and m.game = p_game)) and m.winner_id is not null
      and m.created_at >= (select since from span) group by m.winner_id
    union all
    select b.user_id, b.score, null, b.reached_at from public.best_scores b
    where p_kind = 'oyun' and b.game = p_game and coalesce(p_period, '') not in ('day', 'week')
    union all
    select r.user_id, r.score, null, r.created_at from (
      select distinct on (s.user_id) s.user_id, s.score, s.created_at from public.scores s
      where p_kind = 'oyun' and s.game = p_game and p_period in ('day', 'week') and s.created_at >= (select since from span)
      order by s.user_id, s.score desc, s.created_at) r
  )
  select rank() over (order by f.value desc), row_number() over (order by f.value desc, f.at, f.user_id), f.user_id, f.value, f.games
  from found f
  where f.value > 0 and f.user_id not in (select id from public.profiles where suspended_at is not null)
    and (not coalesce(p_following, false) or f.user_id = auth.uid()
      or f.user_id in (select w.followee_id from public.follows w where w.follower_id = auth.uid()));
end $$;

create function public.badges(p_user uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select to_jsonb(array_remove(array[
    case when exists (select 1 from public.staff where user_id = p_user) then 'kurucu' end,
    case when exists (select 1 from public.weekly_stars where user_id = p_user
      and week = date_trunc('week', public.salon_today()::timestamp)::date - 7) then 'yildiz' end], null))
$$;

create function public.board_page(p_kind text, p_game text, p_period text, p_following boolean, p_offset integer, p_limit integer) returns jsonb
language sql stable security definer set search_path = '' as $$
  with b as materialized (select * from public.board(p_kind, p_game, p_period, p_following)),
  shown as (
    select b.line, b.user_id = auth.uid() as mine, jsonb_build_object('place', b.place, 'username', p.username, 'avatar', p.avatar, 'value', b.value,
      'is_me', b.user_id = auth.uid(), 'badges', public.badges(b.user_id))
      || case when p_kind = 'puan' then jsonb_build_object('games', b.games) else '{}' end as r
    from b join public.profiles p on p.id = b.user_id
    where b.user_id = auth.uid() or (b.line > greatest(coalesce(p_offset, 0), 0) and b.line <= greatest(coalesce(p_offset, 0), 0)::bigint + p_limit)
  )
  select jsonb_build_object('total', (select count(*) from b),
    'rows', coalesce((select jsonb_agg(r order by line) from shown
      where line > greatest(coalesce(p_offset, 0), 0) and line <= greatest(coalesce(p_offset, 0), 0)::bigint + p_limit), '[]'),
    'me', (select r from shown where mine))
$$;

create function public.ranking(p_kind text, p_offset integer) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  if p_kind is null or p_kind not in ('puan', 'hafta', 'duello') then raise exception 'unknown kind'; end if;
  return public.board_page(p_kind, null, null, false, p_offset, 50);
end $$;

create function public.game_ranking(p_game text, p_period text, p_following boolean, p_offset integer) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  if not public.is_duel(p_game) and not exists (select 1 from public.game_limits where game = p_game) then raise exception 'unknown game'; end if;
  return public.board_page('oyun', p_game, p_period, p_following, p_offset, 50);
end $$;

create function public.game_top(p_game text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  if not public.is_duel(p_game) and not exists (select 1 from public.game_limits where game = p_game) then raise exception 'unknown game'; end if;
  return public.board_page('oyun', p_game, 'all', false, 0, 3);
end $$;

create function public.announcement() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('id', a.id, 'text', a.text) from public.announcements a
  where auth.uid() is not null and (a.until is null or a.until > now()) order by a.id desc limit 1
$$;

-- Older functions: same answers, without suspended accounts ----------------------------------

create or replace function public.submit_score(p_game text, p_score integer) returns void
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := public.member();
  limit_score integer;
begin
  select max_score into limit_score from public.game_limits where game = p_game;
  if limit_score is null then raise exception 'unknown game'; end if;
  if p_score is null or p_score <= 0 or p_score > limit_score then raise exception 'invalid score'; end if;
  if exists (select 1 from public.scores where user_id = me and created_at > now() - interval '3 seconds') then
    raise exception 'too fast';
  end if;
  insert into public.scores (user_id, game, score) values (me, p_game, p_score);
  perform public.log_activity(me, 'tur', p_game, p_score, '{}');
end $$;

create or replace function public.finish_run(p_game text, p_score integer, p_act integer, p_seconds integer, p_daily date)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  me uuid := public.member();
  today date := public.salon_today();
  mine public.salon;
  limit_score integer;
  act integer := least(greatest(coalesce(p_act, 1), 1), 12);
  seconds integer;
  gained integer := 0;
  target integer;
  before integer;
  won text[] := '{}';
  total integer;
  kinds integer;
  used integer;
  done integer;
  best integer;
  spot integer;
  ahead jsonb;
begin
  select max_score into limit_score from public.game_limits where game = p_game;
  if limit_score is null then raise exception 'unknown game'; end if;
  if p_score is null or p_score <= 0 or p_score > limit_score then raise exception 'invalid score'; end if;

  insert into public.salon (user_id) values (me) on conflict do nothing;
  -- One run at a time for each person; the rest of the function relies on this lock.
  select * into mine from public.salon where user_id = me for update;
  if mine.last_run_at > now() - interval '3 seconds' then raise exception 'too fast'; end if;
  -- A run cannot have lasted longer than the time since the previous one.
  seconds := least(greatest(coalesce(p_seconds, 0), 0), 3600, extract(epoch from now() - mine.last_run_at)::integer);
  update public.salon set last_run_at = now() where user_id = me;

  -- The day may turn while a run is on, so yesterday's programme still counts for a short while.
  if p_daily is not null and (p_daily = today or (p_daily = today - 1 and (now() at time zone 'Europe/Istanbul')::time < time '00:30')) then
    select d.goal into target from public.daily_games(p_daily) d where d.game = p_game;
  end if;

  insert into public.scores (user_id, game, score, daily) values (me, p_game, p_score, case when target is not null then p_daily end);
  insert into public.play_counts (user_id, game, runs, best_act) values (me, p_game, 1, act)
  on conflict (user_id, game) do update set runs = public.play_counts.runs + 1, best_act = greatest(public.play_counts.best_act, act);
  perform public.log_activity(me, 'tur', p_game, p_score, jsonb_build_object('act', act, 'seconds', seconds));
  gained := gained + public.add_tickets(me, least(12, seconds / 30));

  if target is not null then
    select r.score into before from public.daily_results r where r.user_id = me and r.day = p_daily and r.game = p_game;
    insert into public.daily_results (user_id, day, game, score) values (me, p_daily, p_game, p_score)
    on conflict (user_id, day, game) do update set score = excluded.score, reached_at = now()
      where excluded.score > public.daily_results.score;
    if coalesce(before, 0) < target and p_score >= target then
      gained := gained + public.add_tickets(me, 20);
      select count(*) into done from public.daily_results r join public.daily_games(p_daily) d on d.game = r.game
        where r.user_id = me and r.day = p_daily and r.score >= d.goal;
      if done = 3 then gained := gained + public.add_tickets(me, 40); end if;
      won := won || public.award(me, 'gunun-uclusu', done = 3);
    end if;
    if mine.last_day is null or p_daily > mine.last_day then
      used := public.streak_after(mine.last_day, mine.free_used, p_daily);
      mine.streak := case when used is null then 1 else mine.streak + 1 end;
      mine.free_used := coalesce(used, 0);
      update public.salon set streak = mine.streak, free_used = mine.free_used, last_day = p_daily,
        best_streak = greatest(best_streak, mine.streak) where user_id = me;
    end if;
  end if;

  select goal into target from public.daily_pool where game = p_game;
  won := won || public.award(me, p_game || ':perde', act >= 3)
    || public.award(me, p_game || ':hedef', p_score >= target)
    || public.award(me, p_game || ':usta', p_score >= target * 3);
  select sum(runs), count(*) into total, kinds from public.play_counts where user_id = me;
  won := won || public.award(me, 'ilk-tur', true) || public.award(me, 'on-tur', total >= 10) || public.award(me, 'yuz-tur', total >= 100)
    || public.award(me, 'bes-oyun', kinds >= 5) || public.award(me, 'on-iki-oyun', kinds >= 12)
    || public.award(me, 'uzun-soluk', seconds >= 600)
    || public.award(me, 'seri-3', mine.streak >= 3) || public.award(me, 'seri-7', mine.streak >= 7);
  if cardinality(won) > 0 then gained := gained + public.add_tickets(me, 5 * cardinality(won)); end if;

  -- The place belongs to the player's record, not to this run.
  select score into best from public.best_scores where user_id = me and game = p_game;
  select 1 + count(*) into spot from public.best_scores b where b.game = p_game and b.score > best
    and b.user_id not in (select id from public.profiles where suspended_at is not null);
  select jsonb_build_object('username', p.username, 'score', b.score) into ahead
    from public.best_scores b join public.profiles p on p.id = b.user_id
    where b.game = p_game and b.score > best and p.suspended_at is null order by b.score, b.reached_at desc limit 1;

  select * into mine from public.salon where user_id = me;
  return jsonb_build_object('gained', gained, 'tickets', mine.tickets, 'level', public.salon_level(mine.tickets), 'streak', mine.streak, 'won', to_jsonb(won),
    'place', spot, 'next', ahead);
end $$;

create or replace function public.leaderboard(p_game text, p_period text)
returns table (place bigint, username text, avatar text, score integer, is_me boolean)
language sql stable security definer set search_path = '' as $$
  with best as (
    select b.user_id, b.score, b.reached_at as first_at from public.best_scores b
    where b.game = p_game and coalesce(p_period, '') not in ('day', 'week')
    union all
    select s.user_id, max(s.score), min(s.created_at) from public.scores s
    where s.game = p_game and p_period in ('day', 'week')
      and s.created_at >= date_trunc(p_period, now() at time zone 'Europe/Istanbul') at time zone 'Europe/Istanbul'
    group by s.user_id
  ), ranked as (
    select rank() over (order by score desc) as place, row_number() over (order by score desc, first_at) as line, user_id, score from best
    where user_id not in (select id from public.profiles where suspended_at is not null)
  )
  select r.place, p.username, p.avatar, r.score, r.user_id = (select auth.uid())
  from ranked r join public.profiles p on p.id = r.user_id
  where r.line <= 50 or r.user_id = (select auth.uid())
  order by r.line
$$;

create or replace function public.leaderboard_following(p_game text, p_period text)
returns table (place bigint, username text, avatar text, score integer, is_me boolean)
language sql stable security definer set search_path = '' as $$
  with circle as (
    select auth.uid() as id union select f.followee_id from public.follows f where f.follower_id = auth.uid()
  ), best as (
    select b.user_id, b.score, b.reached_at as first_at from public.best_scores b join circle c on c.id = b.user_id
    where b.game = p_game and coalesce(p_period, '') not in ('day', 'week')
    union all
    select s.user_id, max(s.score), min(s.created_at) from public.scores s join circle c on c.id = s.user_id
    where s.game = p_game and p_period in ('day', 'week')
      and s.created_at >= date_trunc(p_period, now() at time zone 'Europe/Istanbul') at time zone 'Europe/Istanbul'
    group by s.user_id
  )
  -- At most 200 people can be followed, so the list needs no cut.
  select rank() over (order by b.score desc), p.username, p.avatar, b.score, b.user_id = auth.uid()
  from best b join public.profiles p on p.id = b.user_id where p.suspended_at is null order by b.score desc, b.first_at
$$;

create or replace function public.daily_board(p_game text) returns table (place bigint, username text, avatar text, score integer, is_me boolean)
language sql stable security definer set search_path = '' as $$
  with ranked as (
    select rank() over (order by r.score desc) as place, row_number() over (order by r.score desc, r.reached_at) as line, r.user_id, r.score, r.reached_at
    from public.daily_results r where r.day = public.salon_today() and r.game = p_game
      and r.user_id not in (select id from public.profiles where suspended_at is not null))
  select r.place, p.username, p.avatar, r.score, r.user_id = auth.uid()
  from ranked r join public.profiles p on p.id = r.user_id
  where auth.uid() is not null and (r.line <= 50 or r.user_id = auth.uid())
  order by r.line
$$;

create or replace function public.set_frame(p_frame text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := public.member();
  needed integer := case p_frame when 'sade' then 1 when 'zikzak' then 2 when 'dantel' then 4 when 'yildiz' then 6 when 'perde' then 9 when 'altin' then 13 end;
begin
  if needed is null then raise exception 'unknown frame'; end if;
  insert into public.salon (user_id) values (me) on conflict do nothing;
  update public.salon set frame = p_frame where user_id = me and public.salon_level(tickets) >= needed;
  if not found then raise exception 'locked'; end if;
end $$;

create or replace function public.set_follow(p_username text, p_on boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := public.member();
  other uuid;
begin
  select id into other from public.profiles where username = lower(trim(p_username));
  if other is null then raise exception 'no such player'; end if;
  if other = me then raise exception 'self'; end if;
  if not coalesce(p_on, false) then
    delete from public.follows where follower_id = me and followee_id = other;
    return;
  end if;
  perform 1 from public.profiles where id = me for no key update;
  if (select count(*) from public.follows where follower_id = me) >= 200 then raise exception 'too many'; end if;
  insert into public.follows values (me, other) on conflict do nothing;
end $$;

-- A suspended player's page is empty for everyone else.
create or replace function public.salon_profile(p_username text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'username', p.username, 'avatar', p.avatar, 'is_me', p.id = auth.uid(),
    'badges', public.badges(p.id), 'points', coalesce(b.value, 0), 'place', b.place,
    'tickets', coalesce(s.tickets, 0), 'level', public.salon_level(coalesce(s.tickets, 0)), 'frame', coalesce(s.frame, 'sade'),
    'streak', case when public.streak_after(s.last_day, s.free_used, public.salon_today()) is null then 0 else s.streak end, 'best_streak', coalesce(s.best_streak, 0),
    'following', exists (select 1 from public.follows f where f.follower_id = auth.uid() and f.followee_id = p.id),
    'achievements', coalesce((select jsonb_agg(a.id order by a.created_at desc) from public.achievements a where a.user_id = p.id), '[]'),
    'records', coalesce((select jsonb_agg(jsonb_build_object('game', c.game, 'runs', c.runs, 'act', c.best_act,
      'score', (select b.score from public.best_scores b where b.user_id = p.id and b.game = c.game)) order by c.runs desc)
      from public.play_counts c where c.user_id = p.id), '[]'),
    'wins', (select count(*) from public.matches m where m.winner_id = p.id),
    'losses', (select count(*) from public.matches m where m.loser_id = p.id),
    -- Opponents are named only on the player's own page.
    'matches', case when p.id = auth.uid() then coalesce((select jsonb_agg(to_jsonb(r)) from (
      select m.game, m.created_at, m.winner_id = p.id as won, o.username as rival
      from public.matches m left join public.profiles o on o.id = case when m.winner_id = p.id then m.loser_id else m.winner_id end
      where p.id in (m.winner_id, m.loser_id) order by m.created_at desc limit 20) r), '[]') end,
    'follows', case when p.id = auth.uid() then coalesce((select jsonb_agg(jsonb_build_object('username', o.username, 'avatar', o.avatar) order by o.username)
      from public.follows f join public.profiles o on o.id = f.followee_id where f.follower_id = p.id and o.suspended_at is null), '[]') end)
  from public.profiles p left join public.salon s on s.user_id = p.id
    left join public.board('puan', null, null, false) b on b.user_id = p.id
  where auth.uid() is not null and p.username = lower(trim(p_username)) and (p.suspended_at is null or p.id = auth.uid())
$$;

-- Rooms --------------------------------------------------------------------------------------

create function public.open_room(p_user uuid, p_game text, p_public boolean) returns public.rooms
language plpgsql security definer set search_path = '' as $$
declare
  alphabet constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  room public.rooms;
begin
  if (select count(*) from public.rooms where host_id = p_user and created_at > now() - interval '10 minutes') >= 20 then
    raise exception 'too many rooms';
  end if;
  update public.rooms set closed_at = now() where host_id = p_user and closed_at is null;
  loop
    begin
      insert into public.rooms (code, game, host_id, public)
      values ((select string_agg(substr(alphabet, 1 + floor(random() * length(alphabet))::int, 1), '')
               from generate_series(1, 5)), p_game, p_user, p_public)
      returning * into room;
      exit;
    exception when unique_violation then
      null; -- code collision: try another one
    end;
  end loop;
  perform public.log_activity(p_user, 'oda', p_game, null, jsonb_build_object('step', 'kurdu', 'quick', p_public));
  return room;
end $$;

create or replace function public.create_room(p_game text) returns public.rooms
language plpgsql security definer set search_path = '' as $$
begin
  return public.open_room(public.member(), p_game, false);
end $$;

create or replace function public.join_room(p_code text) returns public.rooms
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := public.member();
  room public.rooms;
begin
  select * into room from public.rooms
    where code = upper(trim(p_code)) and closed_at is null and created_at > now() - interval '3 hours'
    for update;
  if not found then raise exception 'room not found'; end if;
  if room.host_id = me or room.guest_id = me then return room; end if;
  if room.guest_id is not null then raise exception 'room full'; end if;
  update public.rooms set guest_id = me where id = room.id returning * into room;
  perform public.log_activity(me, 'oda', room.game, null, jsonb_build_object('step', 'katildi', 'quick', false));
  return room;
end $$;

create or replace function public.quick_match(p_game text) returns public.rooms
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := public.member();
  mine public.rooms;
  other public.rooms;
begin
  perform pg_advisory_xact_lock(hashtext('quick_match:' || p_game));
  -- A room someone just joined is handed back however long its host had waited.
  select * into mine from public.rooms where host_id = me and game = p_game and public and closed_at is null
    and case when guest_id is null then created_at > now() - interval '10 minutes' else matched_at > now() - interval '20 seconds' end
    order by created_at desc limit 1 for update;
  if mine.guest_id is not null then return mine; end if;
  -- Only the younger of two waiting rooms gives way, so both cannot leave at once.
  select * into other from public.rooms where game = p_game and public and guest_id is null and closed_at is null and host_id <> me
    and seen_at > now() - interval '9 seconds' and created_at > now() - interval '9 minutes' and (mine.id is null or (created_at, id) < (mine.created_at, mine.id))
    order by created_at, id limit 1 for update;
  if other.id is not null then
    -- Joining and leaving over and over would close the rooms of people who wait.
    if (select count(*) from public.rooms where guest_id = me and matched_at > now() - interval '10 minutes') >= 15 then
      raise exception 'too many rooms';
    end if;
    if mine.id is not null then update public.rooms set closed_at = now() where id = mine.id; end if;
    update public.rooms set guest_id = me, matched_at = now() where id = other.id returning * into other;
    perform public.log_activity(me, 'oda', p_game, null, jsonb_build_object('step', 'katildi', 'quick', true));
    return other;
  end if;
  if mine.id is not null then
    update public.rooms set seen_at = now() where id = mine.id returning * into mine;
    return mine;
  end if;
  return public.open_room(me, p_game, true);
end $$;

create or replace function public.report_match(p_room uuid, p_round integer, p_winner uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := public.member();
  room public.rooms;
  loser uuid;
begin
  select * into room from public.rooms where id = p_room for update;
  if not found or room.guest_id is null or me not in (room.host_id, room.guest_id)
     or p_winner not in (room.host_id, room.guest_id) then
    raise exception 'not allowed';
  end if;
  insert into public.match_reports values (p_room, p_round, me, p_winner) on conflict do nothing;
  if (select count(*) from public.match_reports
      where room_id = p_room and round = p_round and winner_id = p_winner) = 2 then
    loser := case when p_winner = room.host_id then room.guest_id else room.host_id end;
    insert into public.matches (room_id, round, game, winner_id, loser_id)
    values (p_room, p_round, room.game, p_winner, loser) on conflict (room_id, round) do nothing;
    if found then
      -- Always in the same order, so two rooms finishing at once cannot block each other.
      perform public.add_tickets(least(p_winner, loser), 6);
      perform public.add_tickets(greatest(p_winner, loser), 6);
      perform public.award(p_winner, 'ilk-galibiyet', true);
      perform public.award(p_winner, 'on-galibiyet', (select count(*) from public.matches where winner_id = p_winner) >= 10);
    end if;
  end if;
end $$;

-- The panel ----------------------------------------------------------------------------------

create function public.is_online(p_seen timestamptz) returns boolean
language sql stable set search_path = '' as $$ select coalesce(p_seen > now() - interval '3 minutes', false) $$;

create function public.log_admin(p_actor uuid, p_action text, p_target text, p_detail jsonb) returns void
language sql security definer set search_path = '' as $$
  insert into public.admin_log (actor, action, target, detail)
  select username, p_action, p_target, p_detail from public.profiles where id = p_actor
$$;

create function public.admin_overview() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  today date := public.salon_today();
  since timestamptz := (public.salon_today() - 29)::timestamp at time zone 'Europe/Istanbul';
  days jsonb;
begin
  if not public.is_staff() then raise exception 'not allowed'; end if;
  with a as (
    select (x.at at time zone 'Europe/Istanbul')::date as day, x.user_id, count(*) filter (where x.kind = 'kayit') as signups, count(*) filter (where x.kind = 'tur') as runs
    from public.activity x where x.at >= since group by 1, 2
  ), a2 as (
    select day, count(*) as visitors, sum(signups) as signups, sum(runs) as runs from a group by day
  ), m as (
    select (x.created_at at time zone 'Europe/Istanbul')::date as day, count(*) as matches from public.matches x where x.created_at >= since group by 1
  )
  select jsonb_agg(jsonb_build_object('day', d.day, 'visitors', coalesce(a2.visitors, 0), 'signups', coalesce(a2.signups, 0),
    'runs', coalesce(a2.runs, 0), 'matches', coalesce(m.matches, 0)) order by d.day) into days
  from (select today - n as day from generate_series(0, 29) n) d left join a2 on a2.day = d.day left join m on m.day = d.day;
  return jsonb_build_object(
    'online', coalesce((select jsonb_agg(jsonb_build_object('username', p.username, 'avatar', p.avatar, 'place', s.place, 'seen_at', s.seen_at, 'touch', s.touch) order by s.seen_at desc)
      from public.presence s join public.profiles p on p.id = s.user_id where public.is_online(s.seen_at) and p.suspended_at is null), '[]'),
    'today', (days -> 29) - 'day',
    'days', days,
    'hours', (select jsonb_agg(jsonb_build_object('dow', d, 'hour', h, 'count', coalesce(c.n, 0)) order by d, h)
      from generate_series(1, 7) d cross join generate_series(0, 23) h left join (
        select extract(isodow from l.t)::integer as dow, extract(hour from l.t)::integer as hour, count(*) as n
        from (select x.at at time zone 'Europe/Istanbul' as t from public.activity x where x.at >= since) l group by 1, 2) c on c.dow = d and c.hour = h),
    'games', coalesce((select jsonb_agg(jsonb_build_object('game', g.game, 'runs', g.runs, 'players', g.players) order by g.runs desc, g.game) from (
      select x.game, count(*) as runs, count(distinct x.user_id) as players from public.activity x where x.kind = 'tur' and x.at >= since group by x.game
      union all
      select x.game, count(distinct x.id), count(distinct u.id) from public.matches x cross join lateral (values (x.winner_id), (x.loser_id)) u(id)
      where x.created_at >= since group by x.game) g), '[]'),
    'perf', coalesce((select jsonb_agg(jsonb_build_object('place', f.place, 'fps', f.fps, 'load', f.load, 'quality', f.quality, 'runs', f.runs) order by f.runs desc, f.place) from (
      select x.place, round(sum(x.fps::bigint * x.runs)::numeric / sum(x.runs)) as fps, round(sum(x.load::bigint * x.runs)::numeric / sum(x.runs)) as load,
        round(sum(x.quality::bigint * x.runs)::numeric / sum(x.runs)) as quality, sum(x.runs) as runs
      from public.perf_stats x where x.runs > 0 group by x.place) f), '[]'));
end $$;

create function public.admin_activity(p_username text, p_game text, p_kind text, p_day date, p_before bigint) returns jsonb
language plpgsql stable security definer set search_path = '' set plan_cache_mode = 'force_custom_plan' as $$
declare
  who uuid;
  since timestamptz := p_day::timestamp at time zone 'Europe/Istanbul';
  till timestamptz := (p_day + 1)::timestamp at time zone 'Europe/Istanbul';
  lines jsonb;
begin
  if not public.is_staff() then raise exception 'not allowed'; end if;
  if trim(p_username) <> '' then
    select id into who from public.profiles where username = lower(trim(p_username));
    if who is null then return jsonb_build_object('rows', '[]'::jsonb, 'more', false); end if;
  end if;
  select coalesce(jsonb_agg(jsonb_build_object('id', x.id, 'at', x.at, 'username', p.username, 'avatar', p.avatar, 'kind', x.kind, 'game', x.game, 'value', x.value,
    'detail', case when x.kind = 'mac' then x.detail || jsonb_build_object('rival', r.username) else x.detail end, 'touch', x.touch) order by x.id desc), '[]') into lines
  from (
    select a.* from public.activity a
    where (who is null or a.user_id = who)
      and (coalesce(p_game, '') = '' or a.game = p_game or (p_game = 'glitch-matrix' and a.game in ('glitch-matrix-classic', 'glitch-matrix-ordered')))
      and (coalesce(p_kind, '') = '' or a.kind = p_kind)
      and (p_day is null or (a.at >= since and a.at < till))
      and (p_before is null or a.id < p_before)
    order by a.id desc limit 51) x
  join public.profiles p on p.id = x.user_id
  left join public.profiles r on x.kind = 'mac' and r.id = (x.detail ->> 'rival')::uuid;
  return jsonb_build_object('rows', lines - 50, 'more', jsonb_array_length(lines) > 50);
end $$;

create function public.admin_players(p_search text, p_sort text, p_offset integer) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  wanted text := lower(trim(coalesce(p_search, '')));
  result jsonb;
begin
  if not public.is_staff() then raise exception 'not allowed'; end if;
  with everyone as (
    select p.id, p.username, p.avatar, p.created_at, p.suspended_at, s.seen_at, coalesce(c.runs, 0) as runs, coalesce(b.value, 0) as points
    from public.profiles p
      left join public.presence s on s.user_id = p.id
      left join (select user_id, sum(runs) as runs from public.play_counts group by user_id) c on c.user_id = p.id
      left join public.board('puan', null, null, false) b on b.user_id = p.id
    where strpos(p.username, wanted) > 0
  ), sorted as (
    select e.*, row_number() over (order by
      case when p_sort = 'yeni' then e.created_at end desc,
      case when p_sort = 'tur' then e.runs end desc,
      case when p_sort = 'puan' then e.points end desc,
      case when p_sort in ('yeni', 'tur', 'puan', 'ad') then null else e.seen_at end desc nulls last,
      e.username) as line
    from everyone e
  )
  select jsonb_build_object('total', (select count(*) from everyone), 'rows', coalesce(jsonb_agg(jsonb_build_object(
    'username', o.username, 'avatar', o.avatar, 'created_at', o.created_at, 'seen_at', o.seen_at, 'online', public.is_online(o.seen_at) and o.suspended_at is null,
    'runs', o.runs, 'points', o.points,
    'wins', (select count(*) from public.matches m where m.winner_id = o.id), 'losses', (select count(*) from public.matches m where m.loser_id = o.id),
    'suspended_at', o.suspended_at, 'badges', public.badges(o.id)) order by o.line), '[]')) into result
  from sorted o where o.line > greatest(coalesce(p_offset, 0), 0) and o.line <= greatest(coalesce(p_offset, 0), 0)::bigint + 50;
  return result;
end $$;

create function public.admin_player(p_username text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_staff() then raise exception 'not allowed'; end if;
  return (select jsonb_build_object(
    'username', p.username, 'avatar', p.avatar, 'created_at', p.created_at, 'seen_at', s.seen_at, 'online', public.is_online(s.seen_at) and p.suspended_at is null,
    'suspended_at', p.suspended_at, 'badges', public.badges(p.id), 'points', coalesce(b.value, 0), 'place', b.place,
    'tickets', coalesce((select tickets from public.salon where user_id = p.id), 0),
    'runs', coalesce((select sum(runs) from public.play_counts where user_id = p.id), 0),
    'records', coalesce((select jsonb_agg(jsonb_build_object('game', r.game, 'score', r.score, 'reached_at', r.reached_at, 'runs', coalesce(c.runs, 0)) order by r.reached_at desc)
      from public.best_scores r left join public.play_counts c on c.user_id = r.user_id and c.game = r.game where r.user_id = p.id), '[]'),
    'matches', coalesce((select jsonb_agg(to_jsonb(x)) from (
      select m.game, m.created_at, m.winner_id = p.id as won, o.username as rival
      from public.matches m left join public.profiles o on o.id = case when m.winner_id = p.id then m.loser_id else m.winner_id end
      where p.id in (m.winner_id, m.loser_id) order by m.created_at desc limit 20) x), '[]'),
    'rooms', coalesce((select jsonb_agg(jsonb_build_object('id', r.id, 'game', r.game, 'code', r.code, 'created_at', r.created_at, 'rival', o.username) order by r.created_at desc)
      from public.rooms r left join public.profiles o on o.id = case when r.host_id = p.id then r.guest_id else r.host_id end
      where p.id in (r.host_id, r.guest_id) and r.closed_at is null), '[]'))
  from public.profiles p left join public.presence s on s.user_id = p.id
    left join public.board('puan', null, null, false) b on b.user_id = p.id
  where p.username = lower(trim(p_username)));
end $$;

-- Raw runs live for 35 days, so an older second best cannot come back.
create function public.admin_remove_best(p_username text, p_game text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  who uuid;
  gone integer;
begin
  if not public.is_staff() then raise exception 'not allowed'; end if;
  select id into who from public.profiles where username = lower(trim(p_username));
  if who is null then raise exception 'no such player'; end if;
  -- The lock finish_run takes: no run of this player can end in the middle.
  perform 1 from public.salon where user_id = who for update;
  select score into gone from public.best_scores where user_id = who and game = p_game for update;
  if gone is null then raise exception 'no score'; end if;

  delete from public.scores where user_id = who and game = p_game and score >= gone;
  delete from public.best_scores where user_id = who and game = p_game;
  insert into public.best_scores (user_id, game, score, reached_at)
  select user_id, game, score, created_at from public.scores where user_id = who and game = p_game order by score desc, created_at limit 1;

  update public.daily_results r set score = left_over.score, reached_at = left_over.created_at
  from (select distinct on (s.daily) s.daily, s.score, s.created_at from public.scores s
    where s.user_id = who and s.game = p_game and s.daily is not null order by s.daily, s.score desc, s.created_at) left_over
  where r.user_id = who and r.game = p_game and r.score >= gone and r.day = left_over.daily;
  delete from public.daily_results where user_id = who and game = p_game and score >= gone;
  perform public.log_admin(auth.uid(), 'remove_best', lower(trim(p_username)), jsonb_build_object('game', p_game, 'score', gone));
end $$;

create function public.admin_close_room(p_room uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare room public.rooms;
begin
  if not public.is_staff() then raise exception 'not allowed'; end if;
  update public.rooms set closed_at = now() where id = p_room and closed_at is null returning * into room;
  if room.id is null then return; end if;
  perform public.log_admin(auth.uid(), 'close_room', (select username from public.profiles where id = room.host_id), jsonb_build_object('game', room.game, 'code', room.code));
end $$;

create function public.admin_announce(p_text text, p_until timestamptz) returns void
language plpgsql security definer set search_path = '' as $$
declare message text := trim(coalesce(p_text, ''));
begin
  if not public.is_staff() then raise exception 'not allowed'; end if;
  if length(message) > 200 then raise exception 'too long'; end if;
  delete from public.announcements where id > 0;
  if message <> '' then insert into public.announcements (text, until) values (message, p_until); end if;
  perform public.log_admin(auth.uid(), 'announce', null, jsonb_build_object('text', message, 'until', p_until));
end $$;

create function public.admin_log_list(p_before bigint) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare lines jsonb;
begin
  if not public.is_staff() then raise exception 'not allowed'; end if;
  select coalesce(jsonb_agg(to_jsonb(x) order by x.id desc), '[]') into lines from (
    select l.id, l.at, l.actor, l.action, l.target, l.detail from public.admin_log l where p_before is null or l.id < p_before order by l.id desc limit 51) x;
  return jsonb_build_object('rows', lines - 50, 'more', jsonb_array_length(lines) > 50);
end $$;

-- For the "yonetim" Edge Function ------------------------------------------------------------

-- The slot is taken before the password is tried and given back when it was right, so parallel
-- guesses cannot share one. Returns null when the hour is used up.
create function public.take_admin_attempt(p_user uuid) returns bigint
language plpgsql security definer set search_path = '' as $$
declare slot bigint;
begin
  perform pg_advisory_xact_lock(hashtext('admin_attempts'));
  delete from public.admin_attempts where created_at < now() - interval '1 hour';
  if (select count(*) from public.admin_attempts where user_id = p_user) >= 10 then return null; end if;
  insert into public.admin_attempts (user_id) values (p_user) returning id into slot;
  return slot;
end $$;

create function public.return_admin_attempt(p_id bigint) returns void
language sql security definer set search_path = '' as $$ delete from public.admin_attempts where id = p_id $$;

-- The database half of an action, all or nothing, record included. The Auth half comes first.
-- A new name is only given to an account that still has the one the staff member saw.
create function public.staff_apply(p_actor uuid, p_target uuid, p_action text, p_from text, p_to text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  old_name text;
begin
  if not exists (select 1 from public.staff where user_id = p_actor) then raise exception 'not allowed'; end if;
  if exists (select 1 from public.staff where user_id = p_target) then raise exception 'protected'; end if;
  select username into old_name from public.profiles where id = p_target for no key update;
  if old_name is null then raise exception 'missing'; end if;
  if p_action = 'suspend' then
    update public.profiles set suspended_at = coalesce(suspended_at, now()) where id = p_target;
    update public.rooms set closed_at = now() where closed_at is null and p_target in (host_id, guest_id);
  elsif p_action = 'restore' then
    update public.profiles set suspended_at = null where id = p_target;
  elsif p_action = 'rename' then
    if old_name is distinct from p_from then raise exception 'stale'; end if;
    update public.profiles set username = p_to where id = p_target;
  elsif p_action is distinct from 'password' then
    raise exception 'unknown action';
  end if;
  -- Refresh tokens go with their session.
  if p_action in ('password', 'suspend') then delete from auth.sessions where user_id = p_target; end if;
  perform public.log_admin(p_actor, p_action, old_name, case when p_action = 'rename' then jsonb_build_object('to', p_to) else '{}' end);
end $$;

-- The star of last week ----------------------------------------------------------------------

create function public.pick_star() returns void
language sql security definer set search_path = '' as $$
  insert into public.weekly_stars (week, user_id, earned)
  select w.week, t.user_id, sum(t.earned)
  from (select date_trunc('week', public.salon_today()::timestamp)::date - 7 as week) w
    join public.ticket_days t on t.day >= w.week and t.day < w.week + 7
    join public.profiles p on p.id = t.user_id and p.suspended_at is null
    left join public.board('puan', null, null, false) b on b.user_id = t.user_id
  where t.user_id not in (select user_id from public.staff)
  group by w.week, t.user_id, b.line having sum(t.earned) > 0
  order by sum(t.earned) desc, b.line nulls last, t.user_id limit 1
  on conflict (week) do nothing
$$;
select public.pick_star();

create or replace procedure public.clean_up() language plpgsql as $$
declare
  gone integer;
begin
  loop
    delete from public.rooms where id in (
      select r.id from public.rooms r
      where coalesce(r.closed_at, greatest(r.created_at, r.seen_at, r.matched_at)) < now() - interval '7 days'
      limit 500 for update skip locked);
    get diagnostics gone = row_count;
    commit;
    exit when gone = 0;
  end loop;
  loop
    delete from public.scores where id in (
      select s.id from public.scores s where s.created_at < now() - interval '35 days' limit 5000);
    get diagnostics gone = row_count;
    commit;
    exit when gone = 0;
  end loop;
  loop
    delete from public.ticket_days where (user_id, day) in (
      select t.user_id, t.day from public.ticket_days t where t.day < public.salon_today() - 35 limit 5000);
    get diagnostics gone = row_count;
    commit;
    exit when gone = 0;
  end loop;
  loop
    delete from public.activity where id in (
      select a.id from public.activity a where a.at < now() - interval '90 days' limit 5000);
    get diagnostics gone = row_count;
    commit;
    exit when gone = 0;
  end loop;
  delete from public.admin_log where at < now() - interval '1 year';
end $$;

-- 21:05 UTC on Sunday is 00:05 on Monday in Istanbul.
do $$ begin
  if exists (select 1 from pg_available_extensions where name = 'pg_cron') then
    perform cron.schedule('weekly-star', '5 21 * * 0', 'select public.pick_star()');
  else
    raise notice 'pg_cron is not available: pick_star() has no schedule';
  end if;
end $$;

-- Rights -------------------------------------------------------------------------------------

revoke execute on function public.member(), public.not_suspended(), public.is_duel(text), public.log_activity(uuid, text, text, integer, jsonb), public.note_row(), public.forget_rival(),
  public.seen(text, boolean), public.board(text, text, text, boolean), public.badges(uuid), public.board_page(text, text, text, boolean, integer, integer),
  public.ranking(text, integer), public.game_ranking(text, text, boolean, integer), public.game_top(text), public.announcement(),
  public.open_room(uuid, text, boolean), public.is_online(timestamptz), public.log_admin(uuid, text, text, jsonb),
  public.admin_overview(), public.admin_activity(text, text, text, date, bigint), public.admin_players(text, text, integer), public.admin_player(text),
  public.admin_remove_best(text, text), public.admin_close_room(uuid), public.admin_announce(text, timestamptz), public.admin_log_list(bigint),
  public.take_admin_attempt(uuid), public.return_admin_attempt(bigint), public.staff_apply(uuid, uuid, text, text, text), public.pick_star()
  from public, anon, authenticated;
grant execute on function public.not_suspended(), public.seen(text, boolean), public.ranking(text, integer), public.game_ranking(text, text, boolean, integer),
  public.game_top(text), public.announcement(),
  public.admin_overview(), public.admin_activity(text, text, text, date, bigint), public.admin_players(text, text, integer), public.admin_player(text),
  public.admin_remove_best(text, text), public.admin_close_room(uuid), public.admin_announce(text, timestamptz), public.admin_log_list(bigint) to authenticated;
grant execute on function public.take_admin_attempt(uuid), public.return_admin_attempt(bigint), public.staff_apply(uuid, uuid, text, text, text) to service_role;
grant select on public.staff, public.profiles to service_role;
