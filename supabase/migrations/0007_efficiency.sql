-- Work that no longer grows with the number of runs: one best row per player and game, indexes
-- for the lookups that had none, a nightly clean-up, and speed figures without any identity.

create table public.best_scores (
  user_id uuid not null references public.profiles (id) on delete cascade,
  game text not null references public.game_limits (game),
  score integer not null check (score > 0),
  reached_at timestamptz not null,
  primary key (user_id, game)
);
create index best_scores_board on public.best_scores (game, score desc, reached_at);
alter table public.best_scores enable row level security;
revoke all on public.best_scores from anon, authenticated;

create function public.keep_best() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.best_scores (user_id, game, score, reached_at)
  values (new.user_id, new.game, new.score, new.created_at)
  on conflict (user_id, game) do update set score = excluded.score, reached_at = excluded.reached_at
    where excluded.score > public.best_scores.score;
  return null;
end $$;
revoke execute on function public.keep_best() from public, anon, authenticated, service_role;
create trigger scores_keep_best after insert on public.scores for each row execute function public.keep_best();

-- The trigger comes first, so a run that ends during the copy is not missed.
insert into public.best_scores (user_id, game, score, reached_at)
select distinct on (user_id, game) user_id, game, score, created_at
from public.scores order by user_id, game, score desc, created_at
on conflict (user_id, game) do update set score = excluded.score, reached_at = excluded.reached_at
  where (excluded.score, public.best_scores.reached_at) > (public.best_scores.score, excluded.reached_at);

create index scores_recent on public.scores (game, created_at);
create index daily_results_game on public.daily_results (game);
create index match_reports_reporter on public.match_reports (reporter_id);
create index match_reports_winner on public.match_reports (winner_id);
create index play_counts_game on public.play_counts (game);
create index run_stats_game on public.run_stats (game);

-- Only one half of each union runs: the other is ruled out by p_period before it starts.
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
  from best b join public.profiles p on p.id = b.user_id order by b.score desc, b.first_at
$$;

create or replace function public.salon_profile(p_username text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'username', p.username, 'avatar', p.avatar, 'is_me', p.id = auth.uid(),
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
      from public.follows f join public.profiles o on o.id = f.followee_id where f.follower_id = p.id), '[]') end)
  from public.profiles p left join public.salon s on s.user_id = p.id
  where auth.uid() is not null and p.username = lower(trim(p_username))
$$;

-- Matches keep their own copy of the game and the players, so an old room can go. A procedure
-- may commit between batches, which keeps locks short; that rules out "security definer" and "set".
create procedure public.clean_up() language plpgsql as $$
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
end $$;
revoke execute on procedure public.clean_up() from public, anon, authenticated, service_role;

-- 00:30 UTC is 03:30 in Istanbul. A database without pg_cron still takes the rest of this file.
do $$ begin
  if exists (select 1 from pg_available_extensions where name = 'pg_cron') then
    create extension if not exists pg_cron with schema pg_catalog;
    grant usage on schema cron to postgres;
    grant all privileges on all tables in schema cron to postgres;
    perform cron.schedule('clean-up', '30 0 * * *', 'call public.clean_up()');
  else
    raise notice 'pg_cron is not available: clean_up() has no schedule';
  end if;
end $$;

-- How fast the site feels. Only totals are kept: no user, no device, no address, no time of day.
create table public.perf_stats (
  day date not null,
  place text not null,
  fps integer not null,
  load integer not null,
  quality integer not null,
  runs integer not null default 0,
  primary key (day, place, fps, load, quality)
);
alter table public.perf_stats enable row level security;
revoke all on public.perf_stats from anon, authenticated;

-- p_fps: frames a second, kept in steps of 10 up to 120. p_load: milliseconds, in steps of 500 up to 6000.
create function public.log_perf(p_place text, p_fps integer, p_load integer, p_quality integer) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if p_fps is null or p_load is null or p_quality is null or p_place is null
     or not (p_place in ('ana', 'glitch-matrix', 'tug-of-type', 'neon-sumo', 'lazer-hokeyi', 'quick-draw', 'duvar-duellosu', 'dort-tas', 'kutu-kapmaca', 'cevir')
       or exists (select 1 from public.game_limits where game = p_place)) then return; end if;
  insert into public.perf_stats (day, place, fps, load, quality, runs)
  values (public.salon_today(), p_place, least(greatest(p_fps, 0) / 10, 12) * 10, least(greatest(p_load, 0) / 500, 12) * 500,
    least(greatest(p_quality, 0), 3), 1)
  on conflict (day, place, fps, load, quality) do update set runs = public.perf_stats.runs + 1
    where public.perf_stats.runs < 100000;
  delete from public.perf_stats where day < public.salon_today() - 14;
end $$;
revoke execute on function public.log_perf(text, integer, integer, integer) from public, anon, authenticated;
grant execute on function public.log_perf(text, integer, integer, integer) to anon, authenticated;

-- Mobile operators put many people behind one address, so the limits are wider. A name that
-- turned out to be taken gives its slot back, up to a limit, so names still cannot be listed freely.
alter table public.signup_attempts add column taken boolean not null default false;

create or replace function public.take_signup_slot(p_ip_hash text) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  perform pg_advisory_xact_lock(hashtext('signup_attempts'));
  delete from public.signup_attempts where created_at < now() - interval '1 hour';
  if (select count(*) from public.signup_attempts where ip_hash = p_ip_hash and not taken) >= 40
     or (select count(*) from public.signup_attempts where not taken) >= 1000 then
    return false;
  end if;
  insert into public.signup_attempts (ip_hash) values (p_ip_hash);
  return true;
end $$;

create function public.return_signup_slot(p_ip_hash text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform pg_advisory_xact_lock(hashtext('signup_attempts'));
  if (select count(*) from public.signup_attempts where ip_hash = p_ip_hash and taken) >= 40
     or (select count(*) from public.signup_attempts where taken) >= 2000 then
    return;
  end if;
  update public.signup_attempts set taken = true where ctid = (
    select a.ctid from public.signup_attempts a where a.ip_hash = p_ip_hash and not a.taken order by a.created_at desc limit 1);
end $$;
revoke execute on function public.return_signup_slot(text) from public, anon, authenticated;
grant execute on function public.return_signup_slot(text) to service_role;
