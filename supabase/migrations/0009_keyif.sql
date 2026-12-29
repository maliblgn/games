-- Three new score tables, two new rooms, and a programme that can grow without changing its past.
insert into public.game_limits (game, max_score) values ('pastane', 500000), ('gardirop', 500000), ('buket', 1000000)
on conflict (game) do nothing;

alter table public.rooms
  drop constraint rooms_game_check,
  add constraint rooms_game_check check (game in (
    'duvar-duellosu', 'tug-of-type', 'quick-draw', 'lazer-hokeyi', 'neon-sumo', 'sivlilik',
    'dort-tas', 'kutu-kapmaca', 'cevir', 'es-kart', 'ayni-kafa'
  ));

create or replace function public.is_duel(p_game text) returns boolean
language sql immutable set search_path = '' as $$
  select coalesce(p_game in ('tug-of-type', 'neon-sumo', 'lazer-hokeyi', 'quick-draw', 'duvar-duellosu', 'dort-tas', 'kutu-kapmaca', 'cevir', 'es-kart'), false)
$$;

-- Duels, and the games two people play together: those have no winner and no table.
create function public.has_rooms(p_game text) returns boolean
language sql immutable set search_path = '' as $$
  select public.is_duel(p_game) or coalesce(p_game in ('ayni-kafa'), false)
$$;
revoke execute on function public.has_rooms(text) from public, anon, authenticated;

-- The game of a day follows from how many games its slot has, so a new one counts from a set day on.
alter table public.daily_pool add column since date not null default '2026-01-01';
insert into public.daily_pool (slot, pos, game, goal, since) values
  (1, 6, 'gardirop', 800, '2027-01-04'),
  (2, 5, 'pastane', 2600, '2027-01-04'),
  (3, 6, 'buket', 8000, '2027-01-04');

create or replace function public.daily_games(p_day date) returns table (slot integer, game text, goal integer)
language sql stable security definer set search_path = '' as $$
  select p.slot, p.game, p.goal from public.daily_pool p
  where p.since <= p_day
    and p.pos = mod(p_day - date '2026-12-28' + 7000, (select count(*)::integer from public.daily_pool q where q.slot = p.slot and q.since <= p_day))
  order by p.slot
$$;

-- The same functions as before with the new games in their lists.
create or replace function public.send_feedback(p_game text, p_mood integer, p_note text, p_act integer, p_touch boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare
  today date := (now() at time zone 'Europe/Istanbul')::date;
  is_member boolean := auth.uid() is not null;
begin
  if p_mood is null or p_mood not between 1 and 3 then raise exception 'invalid mood'; end if;
  if length(coalesce(p_note, '')) > 300 then raise exception 'too long'; end if;
  if p_game is null or not (p_game = 'glitch-matrix' or public.has_rooms(p_game)
    or exists (select 1 from public.game_limits where game = p_game)) then raise exception 'unknown game'; end if;
  perform pg_advisory_xact_lock(hashtext('feedback:' || is_member));
  if (select count(*) from public.feedback where day = today and member = is_member) >= 300 then raise exception 'full'; end if;
  insert into public.feedback (day, game, mood, note, member) values (today, p_game, p_mood, trim(coalesce(p_note, '')), is_member);
end $$;

create or replace function public.seen(p_place text, p_touch boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := public.member();
  last public.presence;
  is_game boolean := public.has_rooms(p_place) or coalesce(p_place = 'glitch-matrix', false)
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

create or replace function public.log_perf(p_place text, p_fps integer, p_load integer, p_quality integer) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if p_fps is null or p_load is null or p_quality is null or p_place is null
     or not (p_place in ('ana', 'glitch-matrix') or public.has_rooms(p_place)
       or exists (select 1 from public.game_limits where game = p_place)) then return; end if;
  insert into public.perf_stats (day, place, fps, load, quality, runs)
  values (public.salon_today(), p_place, least(greatest(p_fps, 0) / 10, 12) * 10, least(greatest(p_load, 0) / 500, 12) * 500,
    least(greatest(p_quality, 0), 3), 1)
  on conflict (day, place, fps, load, quality) do update set runs = public.perf_stats.runs + 1
    where public.perf_stats.runs < 100000;
  delete from public.perf_stats where day < public.salon_today() - 14;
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
  -- Nobody wins a game played together, whatever its two players report.
  if public.has_rooms(room.game) and not public.is_duel(room.game) then return; end if;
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
