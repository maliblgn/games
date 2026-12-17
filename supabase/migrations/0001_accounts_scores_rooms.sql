-- Accounts, leaderboards and private rooms. Clients read through RLS and write only through functions.

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  username text not null unique check (username ~ '^[a-z0-9_]{3,16}$'),
  avatar text not null default 'gamepad-cyan' check (avatar ~ '^[a-z]+-[a-z]+$'),
  created_at timestamptz not null default now()
);

create table public.game_limits (
  game text primary key,
  max_score integer not null
);
insert into public.game_limits values
  ('gravity-type', 200000), ('glitch-matrix-classic', 100), ('glitch-matrix-ordered', 100),
  ('orbit-pulse', 20000), ('atilim', 200000), ('yanki', 100000), ('balyoz', 500000),
  ('ayna', 200000), ('kutup', 100000);

create table public.scores (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles (id) on delete cascade,
  game text not null references public.game_limits (game),
  score integer not null check (score > 0),
  created_at timestamptz not null default now()
);
create index scores_game_score on public.scores (game, score desc, created_at);
create index scores_user on public.scores (user_id, created_at desc);

create table public.rooms (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  game text not null check (game in ('duvar-duellosu', 'tug-of-type', 'quick-draw', 'lazer-hokeyi', 'neon-sumo')),
  host_id uuid not null references public.profiles (id) on delete cascade,
  guest_id uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  closed_at timestamptz
);
create index rooms_host on public.rooms (host_id, created_at desc);
create index rooms_guest on public.rooms (guest_id);

create table public.match_reports (
  room_id uuid not null references public.rooms (id) on delete cascade,
  round integer not null check (round between 1 and 1000),
  reporter_id uuid not null references public.profiles (id) on delete cascade,
  winner_id uuid not null,
  primary key (room_id, round, reporter_id)
);

create table public.matches (
  id bigint generated always as identity primary key,
  room_id uuid not null,
  round integer not null,
  game text not null,
  winner_id uuid references public.profiles (id) on delete set null,
  loser_id uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  unique (room_id, round)
);
create index matches_winner on public.matches (winner_id, created_at desc);
create index matches_loser on public.matches (loser_id, created_at desc);

-- Short-lived registration throttle; only a hash of the address is kept.
create table public.signup_attempts (
  ip_hash text not null,
  created_at timestamptz not null default now()
);
create index signup_attempts_ip on public.signup_attempts (ip_hash, created_at);

alter table public.profiles enable row level security;
alter table public.game_limits enable row level security;
alter table public.scores enable row level security;
alter table public.rooms enable row level security;
alter table public.match_reports enable row level security;
alter table public.matches enable row level security;
alter table public.signup_attempts enable row level security;

revoke all on public.profiles, public.game_limits, public.scores, public.rooms,
  public.match_reports, public.matches, public.signup_attempts from anon, authenticated;
grant select on public.profiles, public.scores, public.rooms, public.matches to authenticated;
grant update (avatar) on public.profiles to authenticated;

create policy profiles_read on public.profiles for select to authenticated using (true);
create policy profiles_update_own on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));
create policy scores_read on public.scores for select to authenticated using (true);
create policy rooms_read_members on public.rooms for select to authenticated
  using ((select auth.uid()) in (host_id, guest_id));
create policy matches_read_own on public.matches for select to authenticated
  using ((select auth.uid()) in (winner_id, loser_id));

create function public.submit_score(p_game text, p_score integer) returns void
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  limit_score integer;
begin
  if me is null then raise exception 'not signed in'; end if;
  select max_score into limit_score from public.game_limits where game = p_game;
  if limit_score is null then raise exception 'unknown game'; end if;
  if p_score is null or p_score <= 0 or p_score > limit_score then raise exception 'invalid score'; end if;
  if exists (select 1 from public.scores where user_id = me and created_at > now() - interval '3 seconds') then
    raise exception 'too fast';
  end if;
  insert into public.scores (user_id, game, score) values (me, p_game, p_score);
end $$;

-- Best score per player; returns the top 50 plus the caller's own row.
create function public.leaderboard(p_game text, p_period text)
returns table (place bigint, username text, avatar text, score integer, is_me boolean)
language sql stable security invoker set search_path = '' as $$
  with best as (
    select s.user_id, max(s.score) as score, min(s.created_at) as first_at
    from public.scores s
    where s.game = p_game and s.created_at >= case p_period
      when 'day' then date_trunc('day', now() at time zone 'Europe/Istanbul') at time zone 'Europe/Istanbul'
      when 'week' then date_trunc('week', now() at time zone 'Europe/Istanbul') at time zone 'Europe/Istanbul'
      else '-infinity'::timestamptz end
    group by s.user_id
  ), ranked as (
    select rank() over (order by score desc) as place, user_id, score, first_at from best
  )
  select r.place, p.username, p.avatar, r.score, r.user_id = (select auth.uid())
  from ranked r join public.profiles p on p.id = r.user_id
  where r.place <= 50 or r.user_id = (select auth.uid())
  order by r.place, r.first_at
  limit 60
$$;

create function public.create_room(p_game text) returns public.rooms
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  alphabet constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  room public.rooms;
begin
  if me is null then raise exception 'not signed in'; end if;
  if (select count(*) from public.rooms where host_id = me and created_at > now() - interval '10 minutes') >= 20 then
    raise exception 'too many rooms';
  end if;
  update public.rooms set closed_at = now() where host_id = me and closed_at is null;
  loop
    begin
      insert into public.rooms (code, game, host_id)
      values ((select string_agg(substr(alphabet, 1 + floor(random() * length(alphabet))::int, 1), '')
               from generate_series(1, 5)), p_game, me)
      returning * into room;
      return room;
    exception when unique_violation then
      null; -- code collision: try another one
    end;
  end loop;
end $$;

create function public.join_room(p_code text) returns public.rooms
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  room public.rooms;
begin
  if me is null then raise exception 'not signed in'; end if;
  select * into room from public.rooms
    where code = upper(trim(p_code)) and closed_at is null and created_at > now() - interval '3 hours'
    for update;
  if not found then raise exception 'room not found'; end if;
  if room.host_id = me or room.guest_id = me then return room; end if;
  if room.guest_id is not null then raise exception 'room full'; end if;
  update public.rooms set guest_id = me where id = room.id returning * into room;
  return room;
end $$;

create function public.leave_room(p_room uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid();
begin
  update public.rooms set closed_at = now() where id = p_room and host_id = me;
  update public.rooms set guest_id = null where id = p_room and guest_id = me;
end $$;

-- A match counts only when both players name the same winner.
create function public.report_match(p_room uuid, p_round integer, p_winner uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  room public.rooms;
begin
  select * into room from public.rooms where id = p_room for update;
  if not found or me is null or room.guest_id is null or me not in (room.host_id, room.guest_id)
     or p_winner not in (room.host_id, room.guest_id) then
    raise exception 'not allowed';
  end if;
  insert into public.match_reports values (p_room, p_round, me, p_winner) on conflict do nothing;
  if (select count(*) from public.match_reports
      where room_id = p_room and round = p_round and winner_id = p_winner) = 2 then
    insert into public.matches (room_id, round, game, winner_id, loser_id)
    values (p_room, p_round, room.game, p_winner,
            case when p_winner = room.host_id then room.guest_id else room.host_id end)
    on conflict (room_id, round) do nothing;
  end if;
end $$;

create function public.delete_account() returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  delete from auth.users where id = auth.uid();
end $$;

revoke execute on function public.submit_score(text, integer), public.leaderboard(text, text),
  public.create_room(text), public.join_room(text), public.leave_room(uuid),
  public.report_match(uuid, integer, uuid), public.delete_account() from public, anon;
grant execute on function public.submit_score(text, integer), public.leaderboard(text, text),
  public.create_room(text), public.join_room(text), public.leave_room(uuid),
  public.report_match(uuid, integer, uuid), public.delete_account() to authenticated;

-- Only the two members of a room may use its private Realtime channel "room:<id>".
create policy room_members_receive on realtime.messages for select to authenticated
  using (exists (
    select 1 from public.rooms r
    where 'room:' || r.id::text = (select realtime.topic())
      and (select auth.uid()) in (r.host_id, r.guest_id) and r.closed_at is null));
create policy room_members_send on realtime.messages for insert to authenticated
  with check (exists (
    select 1 from public.rooms r
    where 'room:' || r.id::text = (select realtime.topic())
      and (select auth.uid()) in (r.host_id, r.guest_id) and r.closed_at is null));
