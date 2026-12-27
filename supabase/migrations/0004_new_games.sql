-- Ten new score tables, three new rooms, and room for the longer runs of the older games.
insert into public.game_limits (game, max_score) values
  ('kule', 100000), ('topak', 500000), ('seksek', 200000), ('tugla', 500000), ('kivrim', 500000),
  ('yerlestir', 500000), ('katla', 10000000), ('mayin', 500000), ('sise', 500000), ('bes-harf', 500000)
on conflict (game) do nothing;

update public.game_limits set max_score = 100000 where game = 'orbit-pulse';
update public.game_limits set max_score = 500000 where game in ('gravity-type', 'yanki', 'ayna', 'kutup');
update public.game_limits set max_score = 1000000 where game in ('atilim', 'balyoz');

alter table public.rooms
  drop constraint rooms_game_check,
  add constraint rooms_game_check check (game in (
    'duvar-duellosu', 'tug-of-type', 'quick-draw', 'lazer-hokeyi', 'neon-sumo', 'sivlilik',
    'dort-tas', 'kutu-kapmaca', 'cevir'
  ));
