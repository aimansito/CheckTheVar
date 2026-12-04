-- Grid diario: cuadrícula 3×3. Filas: clubes. Columnas: clubes, nacionalidades o premios.
-- En cada casilla hay que nombrar a un jugador que cumpla la fila y la columna.
--
-- Solo cuentan los jugadores con su trayectoria cargada (los que tienen etapas en
-- player_spells): con datos incompletos se daría por mala una respuesta correcta.
-- La corrección y los puntos se deciden aquí; el navegador nunca recibe las respuestas
-- válidas de una casilla hasta que la partida termina.

create table public.grid_puzzles (
  id           bigserial primary key,
  puzzle_date  date not null unique,
  -- [{"kind": "club"|"nat"|"award", "ref": "<team_id | country code | award_id>"}]
  rows         jsonb not null,
  cols         jsonb not null,
  created_at   timestamptz not null default now()
);

create table public.grid_plays (
  puzzle_id     bigint not null references public.grid_puzzles(id) on delete cascade,
  user_id       uuid not null references public.users(id) on delete cascade,
  -- 9 casillas: null o id del jugador acertado
  cells         jsonb not null default '[null,null,null,null,null,null,null,null,null]'::jsonb,
  guesses_left  smallint not null,
  score         int not null default 0,
  status        text not null default 'started' check (status in ('started', 'finished')),
  started_at    timestamptz not null default now(),
  finished_at   timestamptz,
  primary key (puzzle_id, user_id)
);

-- Cuántas veces se ha elegido cada jugador en cada casilla (para la "rareza").
create table public.grid_picks (
  puzzle_id  bigint not null references public.grid_puzzles(id) on delete cascade,
  cell       smallint not null check (cell between 0 and 8),
  player_id  bigint not null references public.players(id),
  picks      int not null default 0,
  primary key (puzzle_id, cell, player_id)
);

alter table public.grid_puzzles enable row level security;
alter table public.grid_plays   enable row level security;
alter table public.grid_picks   enable row level security;
-- Sin políticas: solo el servidor (service_role) lee y escribe.

-- Jugadores válidos para el Grid: los que tienen la trayectoria cargada.
create or replace function public._grid_in_pool(p_player bigint)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from player_spells where player_id = p_player)
$$;

-- ¿Cumple el jugador el criterio?
create or replace function public._grid_match(p_player bigint, c jsonb)
returns boolean language sql stable security definer set search_path = public as $$
  select case c->>'kind'
    when 'club' then exists (select 1 from player_spells where player_id = p_player and team_id = (c->>'ref')::bigint)
    when 'nat' then exists (select 1 from players where id = p_player and (nationality = c->>'ref' or second_nationality = c->>'ref'))
    when 'award' then exists (select 1 from award_winners where player_id = p_player and award_id = (c->>'ref')::bigint and rank = 1)
    else false end
$$;

-- Jugadores válidos para una casilla (fila × columna).
create or replace function public._grid_valid(r jsonb, c jsonb)
returns table (player_id bigint) language sql stable security definer set search_path = public as $$
  select distinct s.player_id from player_spells s
  where _grid_match(s.player_id, r) and _grid_match(s.player_id, c)
$$;

-- Criterio con su texto (sin respuestas): lo que ve el jugador en la cabecera.
create or replace function public._grid_label(c jsonb)
returns jsonb language sql stable security definer set search_path = public as $$
  select case c->>'kind'
    when 'club' then (select jsonb_build_object('kind', 'club', 'name', coalesce(t.short_name, t.name), 'fullName', t.name)
                      from teams t where t.id = (c->>'ref')::bigint)
    when 'nat' then (select jsonb_build_object('kind', 'nat', 'code', co.code, 'name', co.name_es, 'nameEn', co.name_en)
                     from countries co where co.code = c->>'ref')
    when 'award' then (select jsonb_build_object('kind', 'award', 'slug', a.slug, 'name', a.name)
                       from awards a where a.id = (c->>'ref')::bigint)
  end
$$;

-- Crea (una sola vez) el Grid de un día: filas y columnas al azar con al menos 2 respuestas
-- válidas en cada casilla.
create or replace function public.grid_ensure(p_date date)
returns bigint language plpgsql security definer set search_path = public as $$
declare
  v_id bigint;
  v_rows jsonb;
  v_cols jsonb;
  v_ok boolean;
  i int; r int; k int;
begin
  select id into v_id from grid_puzzles where puzzle_date = p_date;
  if v_id is not null then
    return v_id;
  end if;

  create temp table if not exists _grid_criteria (c jsonb, kind text) on commit drop;
  delete from _grid_criteria;
  insert into _grid_criteria
  select jsonb_build_object('kind', 'club', 'ref', s.team_id::text), 'club'
  from player_spells s join teams t on t.id = s.team_id
  where t.type <> 'national'
  group by s.team_id having count(distinct s.player_id) >= 4;
  insert into _grid_criteria
  select jsonb_build_object('kind', 'nat', 'ref', p.nationality), 'nat'
  from players p where _grid_in_pool(p.id) and p.nationality is not null
  group by p.nationality having count(*) >= 3;
  insert into _grid_criteria
  select jsonb_build_object('kind', 'award', 'ref', w.award_id::text), 'award'
  from award_winners w where w.rank = 1 and w.player_id is not null and _grid_in_pool(w.player_id)
  group by w.award_id having count(distinct w.player_id) >= 4;

  for i in 1..800 loop
    select jsonb_agg(c) into v_rows from (select c from _grid_criteria where kind = 'club' order by random() limit 3) x;
    select jsonb_agg(c) into v_cols from (
      select c from _grid_criteria where not (c <@ v_rows or v_rows @> jsonb_build_array(c)) order by random() limit 3) x;
    v_ok := jsonb_array_length(v_rows) = 3 and jsonb_array_length(v_cols) = 3;
    r := 0;
    while v_ok and r < 3 loop
      k := 0;
      while v_ok and k < 3 loop
        if (select count(*) from _grid_valid(v_rows->r, v_cols->k)) < 2 then
          v_ok := false;
        end if;
        k := k + 1;
      end loop;
      r := r + 1;
    end loop;
    if v_ok then
      insert into grid_puzzles (puzzle_date, rows, cols) values (p_date, v_rows, v_cols)
      on conflict (puzzle_date) do nothing;
      select id into v_id from grid_puzzles where puzzle_date = p_date;
      return v_id;
    end if;
  end loop;
  raise exception 'grid_unavailable';
end $$;

-- Estado del Grid de hoy para un jugador. Las respuestas válidas solo salen con la partida terminada.
create or replace function public.grid_state(p_user uuid, p_date date)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_pz grid_puzzles;
  v_play grid_plays;
  v_reveal jsonb := null;
begin
  select * into v_pz from grid_puzzles where id = grid_ensure(p_date);
  select * into v_play from grid_plays where puzzle_id = v_pz.id and user_id = p_user;

  if v_play.status = 'finished' then
    select jsonb_agg(jsonb_build_object(
             'cell', cell,
             'total', (select count(*) from _grid_valid(v_pz.rows->(cell / 3), v_pz.cols->(cell % 3))),
             'examples', (select coalesce(jsonb_agg(p.known_as order by p.popularity desc, p.known_as), '[]'::jsonb)
                          from (select p.* from _grid_valid(v_pz.rows->(cell / 3), v_pz.cols->(cell % 3)) v
                                join players p on p.id = v.player_id order by p.popularity desc, p.known_as limit 3) p))
           order by cell)
    into v_reveal
    from generate_series(0, 8) cell;
  end if;

  return jsonb_build_object(
    'puzzleId', v_pz.id,
    'date', v_pz.puzzle_date,
    'number', (v_pz.puzzle_date - (select min(puzzle_date) from grid_puzzles)) + 1,
    'rows', (select jsonb_agg(_grid_label(x) order by o) from jsonb_array_elements(v_pz.rows) with ordinality t(x, o)),
    'cols', (select jsonb_agg(_grid_label(x) order by o) from jsonb_array_elements(v_pz.cols) with ordinality t(x, o)),
    'play', case when v_play.puzzle_id is null then null else jsonb_build_object(
      'status', v_play.status,
      'guessesLeft', v_play.guesses_left,
      'score', v_play.score,
      'cells', (select jsonb_agg(
                  case when e = 'null'::jsonb then null else jsonb_build_object(
                    'playerId', (e #>> '{}')::bigint,
                    'name', (select known_as from players where id = (e #>> '{}')::bigint),
                    'rarity', (select round(100.0 * gp.picks / nullif((select sum(picks) from grid_picks g2
                                                where g2.puzzle_id = v_pz.id and g2.cell = o - 1), 0))
                               from grid_picks gp where gp.puzzle_id = v_pz.id and gp.cell = o - 1
                                 and gp.player_id = (e #>> '{}')::bigint)) end
                  order by o)
                from jsonb_array_elements(v_play.cells) with ordinality t(e, o))) end,
    'reveal', v_reveal);
end $$;

-- Cierra la partida: puntos, estadísticas y marca del modo.
create or replace function public._grid_finish(p_puzzle bigint, p_user uuid, p_points_cell int, p_perfect_bonus int)
returns void language plpgsql security definer set search_path = public as $$
declare
  v_filled int;
  v_score int;
  v_mode int;
begin
  select count(*) into v_filled from grid_plays gp, jsonb_array_elements(gp.cells) e
  where gp.puzzle_id = p_puzzle and gp.user_id = p_user and e <> 'null'::jsonb;
  v_score := v_filled * p_points_cell + case when v_filled = 9 then p_perfect_bonus else 0 end;

  update grid_plays set status = 'finished', finished_at = now(), score = v_score
  where puzzle_id = p_puzzle and user_id = p_user and status = 'started';
  if not found then
    return;
  end if;

  select id into v_mode from game_modes where slug = 'grid';
  insert into user_stats (user_id) values (p_user) on conflict (user_id) do nothing;
  update user_stats set
    total_points = total_points + v_score,
    xp = xp + v_score,
    games_played = games_played + 1,
    answers_correct = answers_correct + v_filled,
    answers_total = answers_total + 9,
    updated_at = now()
  where user_id = p_user;

  insert into user_mode_stats (user_id, game_mode_id, games_played, best_score, total_score, best_streak, last_played_at)
  values (p_user, v_mode, 1, v_score, v_score, v_filled, now())
  on conflict (user_id, game_mode_id) do update set
    games_played = user_mode_stats.games_played + 1,
    best_score = greatest(user_mode_stats.best_score, excluded.best_score),
    total_score = user_mode_stats.total_score + excluded.total_score,
    best_streak = greatest(user_mode_stats.best_streak, excluded.best_streak),
    last_played_at = now();
end $$;

-- Un intento: jugador en una casilla. Devuelve si es correcto (sin revelar nada más).
create or replace function public.grid_guess(
  p_user uuid, p_date date, p_cell int, p_player bigint,
  p_guesses int, p_points_cell int, p_perfect_bonus int)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_pz grid_puzzles;
  v_play grid_plays;
  v_correct boolean;
  v_filled int;
begin
  if p_cell < 0 or p_cell > 8 then
    raise exception 'invalid_input';
  end if;
  select * into v_pz from grid_puzzles where id = grid_ensure(p_date);

  -- La partida empieza con el primer intento (y desde ahí cuenta como jugada).
  insert into grid_plays (puzzle_id, user_id, guesses_left) values (v_pz.id, p_user, p_guesses)
  on conflict (puzzle_id, user_id) do nothing;
  select * into v_play from grid_plays where puzzle_id = v_pz.id and user_id = p_user for update;

  if v_play.status <> 'started' or v_play.guesses_left <= 0 then
    raise exception 'session_closed';
  end if;
  if v_play.cells->p_cell <> 'null'::jsonb then
    raise exception 'cell_filled';
  end if;
  if not _grid_in_pool(p_player) then
    raise exception 'invalid_player';
  end if;
  if exists (select 1 from jsonb_array_elements(v_play.cells) e where e <> 'null'::jsonb and (e #>> '{}')::bigint = p_player) then
    raise exception 'player_used';
  end if;

  v_correct := _grid_match(p_player, v_pz.rows->(p_cell / 3)) and _grid_match(p_player, v_pz.cols->(p_cell % 3));

  update grid_plays set
    guesses_left = guesses_left - 1,
    cells = case when v_correct then jsonb_set(cells, array[p_cell::text], to_jsonb(p_player)) else cells end
  where puzzle_id = v_pz.id and user_id = p_user
  returning * into v_play;

  if v_correct then
    insert into grid_picks (puzzle_id, cell, player_id, picks) values (v_pz.id, p_cell, p_player, 1)
    on conflict (puzzle_id, cell, player_id) do update set picks = grid_picks.picks + 1;
  end if;

  select count(*) into v_filled from jsonb_array_elements(v_play.cells) e where e <> 'null'::jsonb;
  if v_filled = 9 or v_play.guesses_left = 0 then
    perform _grid_finish(v_pz.id, p_user, p_points_cell, p_perfect_bonus);
  end if;

  return jsonb_build_object('correct', v_correct, 'cell', p_cell, 'guessesLeft', v_play.guesses_left,
                            'finished', v_filled = 9 or v_play.guesses_left = 0);
end $$;

-- Rendirse: cierra la partida con lo acertado.
create or replace function public.grid_give_up(p_user uuid, p_date date, p_points_cell int, p_perfect_bonus int)
returns void language plpgsql security definer set search_path = public as $$
declare
  v_id bigint;
begin
  select id into v_id from grid_puzzles where puzzle_date = p_date;
  if v_id is null or not exists (select 1 from grid_plays where puzzle_id = v_id and user_id = p_user) then
    raise exception 'session_not_found';
  end if;
  perform _grid_finish(v_id, p_user, p_points_cell, p_perfect_bonus);
end $$;

-- Buscador de jugadores para el Grid: solo los válidos, por nombre, nombre completo o alias.
create or replace function public.grid_search(p_q text)
returns jsonb language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', id, 'name', known_as, 'fullName', full_name) order by rk, popularity desc), '[]'::jsonb)
  from (
    select p.id, p.known_as, p.full_name, p.popularity,
           case when unaccent(lower(p.known_as)) like unaccent(lower(p_q)) || '%' then 0 else 1 end as rk
    from players p
    where _grid_in_pool(p.id)
      and length(trim(p_q)) >= 2
      and (unaccent(lower(p.known_as || ' ' || p.full_name)) like '%' || unaccent(lower(trim(p_q))) || '%'
           or exists (select 1 from player_aliases a where a.player_id = p.id
                      and unaccent(lower(a.alias)) like '%' || unaccent(lower(trim(p_q))) || '%'))
    order by rk, p.popularity desc
    limit 8
  ) x
$$;

do $$
declare f text;
begin
  foreach f in array array[
    '_grid_in_pool(bigint)', '_grid_match(bigint, jsonb)', '_grid_valid(jsonb, jsonb)', '_grid_label(jsonb)',
    'grid_ensure(date)', 'grid_state(uuid, date)', '_grid_finish(bigint, uuid, int, int)',
    'grid_guess(uuid, date, int, bigint, int, int, int)', 'grid_give_up(uuid, date, int, int)', 'grid_search(text)'
  ] loop
    execute format('revoke all on function public.%s from public, anon, authenticated', f);
    execute format('grant execute on function public.%s to service_role', f);
  end loop;
end $$;
