alter table public.rooms
  drop constraint rooms_game_check,
  add constraint rooms_game_check check (game in (
    'duvar-duellosu', 'tug-of-type', 'quick-draw', 'lazer-hokeyi', 'neon-sumo', 'sivlilik'
  ));
