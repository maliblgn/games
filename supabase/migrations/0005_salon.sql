-- Tickets, the daily programme, achievements, following, quick match and run statistics.
-- Clients never write these tables: every change goes through the functions below.

create table public.salon (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  tickets integer not null default 0 check (tickets >= 0),
  frame text not null default 'sade' check (frame in ('sade', 'zikzak', 'dantel', 'yildiz', 'perde', 'altin')),
  streak integer not null default 0,
  best_streak integer not null default 0,
  last_day date,
  free_used integer not null default 0,
  last_run_at timestamptz not null default now() - interval '1 hour'
);
create table public.ticket_days (
  user_id uuid not null references public.profiles (id) on delete cascade,
  day date not null,
  earned integer not null default 0,
  primary key (user_id, day)
);
create table public.play_counts (
  user_id uuid not null references public.profiles (id) on delete cascade,
  game text not null references public.game_limits (game),
  runs integer not null default 0,
  best_act integer not null default 1,
  primary key (user_id, game)
);
create table public.achievements (
  user_id uuid not null references public.profiles (id) on delete cascade,
  id text not null,
  created_at timestamptz not null default now(),
  primary key (user_id, id)
);
create table public.follows (
  follower_id uuid not null references public.profiles (id) on delete cascade,
  followee_id uuid not null references public.profiles (id) on delete cascade,
  primary key (follower_id, followee_id),
  check (follower_id <> followee_id)
);
create index follows_followee on public.follows (followee_id);

-- The programme: one game from each slot a day, the same for everyone.
create table public.daily_pool (
  slot integer not null check (slot between 1 and 3),
  pos integer not null,
  game text not null references public.game_limits (game),
  goal integer not null check (goal > 0),
  primary key (slot, pos),
  unique (game)
);
insert into public.daily_pool (slot, pos, game, goal) values
  (1, 0, 'atilim', 600), (1, 1, 'seksek', 400), (1, 2, 'tugla', 1500), (1, 3, 'kivrim', 400), (1, 4, 'yanki', 300), (1, 5, 'balyoz', 800),
  (2, 0, 'kule', 400), (2, 1, 'kutup', 300), (2, 2, 'orbit-pulse', 150), (2, 3, 'ayna', 400), (2, 4, 'topak', 1500),
  (3, 0, 'yerlestir', 600), (3, 1, 'katla', 2000), (3, 2, 'mayin', 300), (3, 3, 'sise', 300), (3, 4, 'bes-harf', 200), (3, 5, 'gravity-type', 400);

create table public.daily_results (
  user_id uuid not null references public.profiles (id) on delete cascade,
  day date not null,
  game text not null references public.game_limits (game),
  score integer not null check (score > 0),
  reached_at timestamptz not null default now(),
  primary key (user_id, day, game)
);
create index daily_results_board on public.daily_results (day, game, score desc, reached_at);

-- Balance figures. Only totals are kept: no user, no address, no time of day.
create table public.run_stats (
  day date not null,
  game text not null references public.game_limits (game),
  act integer not null,
  bucket integer not null,
  runs integer not null default 0,
  primary key (day, game, act, bucket)
);

alter table public.salon enable row level security;
alter table public.ticket_days enable row level security;
alter table public.play_counts enable row level security;
alter table public.achievements enable row level security;
alter table public.follows enable row level security;
alter table public.daily_pool enable row level security;
alter table public.daily_results enable row level security;
alter table public.run_stats enable row level security;
revoke all on public.salon, public.ticket_days, public.play_counts, public.achievements, public.follows,
  public.daily_pool, public.daily_results, public.run_stats from anon, authenticated;

create function public.salon_today() returns date
language sql stable set search_path = '' as $$ select (now() at time zone 'Europe/Istanbul')::date $$;
create function public.salon_level(p_tickets integer) returns integer
language sql immutable set search_path = '' as $$ select 1 + floor(sqrt(p_tickets / 40.0))::integer $$;
create function public.daily_games(p_day date) returns table (slot integer, game text, goal integer)
language sql stable security definer set search_path = '' as $$
  select p.slot, p.game, p.goal from public.daily_pool p
  where p.pos = mod(p_day - date '2026-12-28' + 7000, (select count(*)::integer from public.daily_pool q where q.slot = p.slot))
  order by p.slot
$$;

-- Everything a person can earn in a day has a ceiling, so repeating short runs leads nowhere.
create function public.add_tickets(p_user uuid, p_amount integer) returns integer
language plpgsql security definer set search_path = '' as $$
declare
  today date := public.salon_today();
  had integer;
  given integer;
begin
  insert into public.salon (user_id) values (p_user) on conflict do nothing;
  -- The person's row is locked first everywhere, so a run and a match ending together cannot deadlock.
  perform 1 from public.salon where user_id = p_user for update;
  insert into public.ticket_days (user_id, day) values (p_user, today) on conflict do nothing;
  select earned into had from public.ticket_days where user_id = p_user and day = today for update;
  given := greatest(0, least(p_amount, 200 - had));
  update public.ticket_days set earned = earned + given where user_id = p_user and day = today;
  update public.salon set tickets = tickets + given where user_id = p_user;
  return given;
end $$;

-- Two missed days in each week are free. Returns the free days used up in the week of p_day,
-- or null when the row is broken.
create function public.streak_after(p_last date, p_used integer, p_day date) returns integer
language sql immutable set search_path = '' as $$
  select case
    when p_last is null then null
    when p_day <= p_last + 1 and date_trunc('week', p_day) = date_trunc('week', p_last) then p_used
    when g.missed > 4 or p_used + g.before > 2 or g.missed - g.before > 2 then null
    when date_trunc('week', p_day) = date_trunc('week', p_last) then p_used + g.missed
    else g.missed - g.before end
  from (select greatest(0, p_day - p_last - 1) as missed,
               least(greatest(0, p_day - p_last - 1), 7 - extract(isodow from p_last)::integer) as before) g
$$;

create function public.award(p_user uuid, p_id text, p_when boolean) returns text[]
language plpgsql security definer set search_path = '' as $$
begin
  if not coalesce(p_when, false) then return '{}'; end if;
  insert into public.achievements (user_id, id) values (p_user, p_id) on conflict do nothing;
  if found then return array[p_id]; end if;
  return '{}';
end $$;

create function public.log_run(p_game text, p_act integer, p_seconds integer) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if p_act is null or p_seconds is null or not exists (select 1 from public.game_limits where game = p_game) then return; end if;
  insert into public.run_stats (day, game, act, bucket, runs)
  values (public.salon_today(), p_game, least(greatest(p_act, 1), 12), least(greatest(p_seconds, 0) / 30, 40), 1)
  on conflict (day, game, act, bucket) do update set runs = public.run_stats.runs + 1
    where public.run_stats.runs < 100000;
  delete from public.run_stats where day < public.salon_today() - 180;
end $$;

create function public.finish_run(p_game text, p_score integer, p_act integer, p_seconds integer, p_daily date)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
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
begin
  if me is null then raise exception 'not signed in'; end if;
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

  insert into public.scores (user_id, game, score) values (me, p_game, p_score);
  insert into public.play_counts (user_id, game, runs, best_act) values (me, p_game, 1, act)
  on conflict (user_id, game) do update set runs = public.play_counts.runs + 1, best_act = greatest(public.play_counts.best_act, act);
  gained := gained + public.add_tickets(me, least(12, seconds / 30));

  -- The day may turn while a run is on, so yesterday's programme still counts for a short while.
  if p_daily is not null and (p_daily = today or (p_daily = today - 1 and (now() at time zone 'Europe/Istanbul')::time < time '00:30')) then
    select d.goal into target from public.daily_games(p_daily) d where d.game = p_game;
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

  select * into mine from public.salon where user_id = me;
  return jsonb_build_object('gained', gained, 'tickets', mine.tickets, 'level', public.salon_level(mine.tickets), 'streak', mine.streak, 'won', to_jsonb(won));
end $$;

-- Older open tabs still call submit_score; they keep working without tickets.

create function public.set_frame(p_frame text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  needed integer := case p_frame when 'sade' then 1 when 'zikzak' then 2 when 'dantel' then 4 when 'yildiz' then 6 when 'perde' then 9 when 'altin' then 13 end;
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  if needed is null then raise exception 'unknown frame'; end if;
  insert into public.salon (user_id) values (auth.uid()) on conflict do nothing;
  update public.salon set frame = p_frame where user_id = auth.uid() and public.salon_level(tickets) >= needed;
  if not found then raise exception 'locked'; end if;
end $$;

create function public.set_follow(p_username text, p_on boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  other uuid;
begin
  if me is null then raise exception 'not signed in'; end if;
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

create function public.salon_profile(p_username text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'username', p.username, 'avatar', p.avatar, 'is_me', p.id = auth.uid(),
    'tickets', coalesce(s.tickets, 0), 'level', public.salon_level(coalesce(s.tickets, 0)), 'frame', coalesce(s.frame, 'sade'),
    'streak', case when public.streak_after(s.last_day, s.free_used, public.salon_today()) is null then 0 else s.streak end, 'best_streak', coalesce(s.best_streak, 0),
    'following', exists (select 1 from public.follows f where f.follower_id = auth.uid() and f.followee_id = p.id),
    'achievements', coalesce((select jsonb_agg(a.id order by a.created_at desc) from public.achievements a where a.user_id = p.id), '[]'),
    'records', coalesce((select jsonb_agg(jsonb_build_object('game', c.game, 'runs', c.runs, 'act', c.best_act,
      'score', (select max(x.score) from public.scores x where x.user_id = p.id and x.game = c.game)) order by c.runs desc)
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

create function public.daily_mine() returns table (game text, score integer)
language sql stable security definer set search_path = '' as $$
  select r.game, r.score from public.daily_results r where r.user_id = auth.uid() and r.day = public.salon_today()
$$;

create function public.daily_board(p_game text) returns table (place bigint, username text, avatar text, score integer, is_me boolean)
language sql stable security definer set search_path = '' as $$
  with ranked as (
    select rank() over (order by r.score desc) as place, row_number() over (order by r.score desc, r.reached_at) as line, r.user_id, r.score, r.reached_at
    from public.daily_results r where r.day = public.salon_today() and r.game = p_game)
  select r.place, p.username, p.avatar, r.score, r.user_id = auth.uid()
  from ranked r join public.profiles p on p.id = r.user_id
  where auth.uid() is not null and (r.line <= 50 or r.user_id = auth.uid())
  order by r.line
$$;

-- The same table as before, except that ties can no longer push the caller's own row out.
create or replace function public.leaderboard(p_game text, p_period text)
returns table (place bigint, username text, avatar text, score integer, is_me boolean)
language sql stable security definer set search_path = '' as $$
  with best as (
    select s.user_id, max(s.score) as score, min(s.created_at) as first_at
    from public.scores s
    where s.game = p_game and s.created_at >= case p_period
      when 'day' then date_trunc('day', now() at time zone 'Europe/Istanbul') at time zone 'Europe/Istanbul'
      when 'week' then date_trunc('week', now() at time zone 'Europe/Istanbul') at time zone 'Europe/Istanbul'
      else '-infinity'::timestamptz end
    group by s.user_id
  ), ranked as (
    select rank() over (order by score desc) as place, row_number() over (order by score desc, first_at) as line, user_id, score from best
  )
  select r.place, p.username, p.avatar, r.score, r.user_id = (select auth.uid())
  from ranked r join public.profiles p on p.id = r.user_id
  where r.line <= 50 or r.user_id = (select auth.uid())
  order by r.line
$$;

create function public.leaderboard_following(p_game text, p_period text)
returns table (place bigint, username text, avatar text, score integer, is_me boolean)
language sql stable security definer set search_path = '' as $$
  with best as (
    select s.user_id, max(s.score) as score, min(s.created_at) as first_at from public.scores s
    where s.game = p_game
      and (s.user_id = auth.uid() or s.user_id in (select f.followee_id from public.follows f where f.follower_id = auth.uid()))
      and s.created_at >= case p_period
        when 'day' then date_trunc('day', now() at time zone 'Europe/Istanbul') at time zone 'Europe/Istanbul'
        when 'week' then date_trunc('week', now() at time zone 'Europe/Istanbul') at time zone 'Europe/Istanbul'
        else '-infinity'::timestamptz end
    group by s.user_id)
  -- At most 200 people can be followed, so the list needs no cut.
  select rank() over (order by b.score desc), p.username, p.avatar, b.score, b.user_id = auth.uid()
  from best b join public.profiles p on p.id = b.user_id order by b.score desc, b.first_at
$$;

-- Quick match. A waiting player calls again every few seconds; that call is also the sign of
-- life, so nobody is paired with a tab that was closed.
alter table public.rooms add column public boolean not null default false, add column seen_at timestamptz not null default now(), add column matched_at timestamptz;
create index rooms_open on public.rooms (game, created_at) where public and guest_id is null and closed_at is null;

create function public.quick_match(p_game text) returns public.rooms
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  mine public.rooms;
  other public.rooms;
begin
  if me is null then raise exception 'not signed in'; end if;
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
    return other;
  end if;
  if mine.id is not null then
    update public.rooms set seen_at = now() where id = mine.id returning * into mine;
    return mine;
  end if;
  mine := public.create_room(p_game);
  update public.rooms set public = true, seen_at = now() where id = mine.id returning * into mine;
  return mine;
end $$;

create or replace function public.report_match(p_room uuid, p_round integer, p_winner uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  room public.rooms;
  loser uuid;
begin
  select * into room from public.rooms where id = p_room for update;
  if not found or me is null or room.guest_id is null or me not in (room.host_id, room.guest_id)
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

revoke execute on function public.salon_today(), public.salon_level(integer), public.daily_games(date), public.add_tickets(uuid, integer),
  public.award(uuid, text, boolean), public.streak_after(date, integer, date), public.log_run(text, integer, integer), public.finish_run(text, integer, integer, integer, date),
  public.set_frame(text), public.set_follow(text, boolean), public.salon_profile(text), public.daily_mine(), public.daily_board(text),
  public.leaderboard_following(text, text), public.quick_match(text) from public, anon, authenticated;
grant execute on function public.finish_run(text, integer, integer, integer, date), public.set_frame(text), public.set_follow(text, boolean),
  public.salon_profile(text), public.daily_mine(), public.daily_board(text), public.leaderboard_following(text, text),
  public.quick_match(text) to authenticated;
-- Guests are counted too; the table holds only totals and its size is bounded.
grant execute on function public.log_run(text, integer, integer) to anon, authenticated;
