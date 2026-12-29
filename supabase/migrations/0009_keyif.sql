-- Three new score tables, three new rooms, and a programme that can grow without changing its past.
insert into public.game_limits (game, max_score) values ('pastane', 500000), ('gardirop', 500000), ('buket', 1000000)
on conflict (game) do nothing;

alter table public.rooms
  drop constraint rooms_game_check,
  add constraint rooms_game_check check (game in (
    'duvar-duellosu', 'tug-of-type', 'quick-draw', 'lazer-hokeyi', 'neon-sumo', 'sivlilik',
    'dort-tas', 'kutu-kapmaca', 'cevir', 'es-kart', 'ayni-kafa', 'ciz-bil'
  ));

create or replace function public.is_duel(p_game text) returns boolean
language sql immutable set search_path = '' as $$
  select coalesce(p_game in ('tug-of-type', 'neon-sumo', 'lazer-hokeyi', 'quick-draw', 'duvar-duellosu', 'dort-tas', 'kutu-kapmaca', 'cevir', 'es-kart'), false)
$$;

-- Duels, and the games two people play together: those have no winner and no table.
create function public.has_rooms(p_game text) returns boolean
language sql immutable set search_path = '' as $$
  select public.is_duel(p_game) or coalesce(p_game in ('ayni-kafa', 'ciz-bil'), false)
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

create or replace function public.quick_match(p_game text) returns public.rooms
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := public.member();
  mine public.rooms;
  other public.rooms;
begin
  -- Drawings between strangers would need somebody to watch over them.
  if p_game = 'ciz-bil' then raise exception 'not allowed'; end if;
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
