-- Grid: generador más eficiente. Probar filas y columnas al azar casi nunca daba con una
-- cuadrícula válida (menos del 0,1 % de las combinaciones lo son). Ahora se eligen 3 clubes
-- para las filas y, de los criterios que funcionan con esas tres filas, 3 columnas al azar.
create or replace function public.grid_ensure(p_date date)
returns bigint language plpgsql security definer set search_path = public as $$
declare
  v_id bigint;
  v_rows jsonb;
  v_cols jsonb;
  i int;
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

  for i in 1..300 loop
    select jsonb_agg(c) into v_rows from (select c from _grid_criteria where kind = 'club' order by random() limit 3) x;
    if jsonb_array_length(v_rows) < 3 then
      exit;
    end if;
    -- Columnas posibles: con al menos 2 respuestas válidas para cada una de las 3 filas.
    select jsonb_agg(c) into v_cols from (
      select g.c from _grid_criteria g
      where not v_rows @> jsonb_build_array(g.c)
        and (select count(*) from _grid_valid(v_rows->0, g.c)) >= 2
        and (select count(*) from _grid_valid(v_rows->1, g.c)) >= 2
        and (select count(*) from _grid_valid(v_rows->2, g.c)) >= 2
      order by random() limit 3) x;
    if coalesce(jsonb_array_length(v_cols), 0) = 3 then
      insert into grid_puzzles (puzzle_date, rows, cols) values (p_date, v_rows, v_cols)
      on conflict (puzzle_date) do nothing;
      select id into v_id from grid_puzzles where puzzle_date = p_date;
      return v_id;
    end if;
  end loop;
  raise exception 'grid_unavailable';
end $$;

revoke all on function public.grid_ensure(date) from public, anon, authenticated;
grant execute on function public.grid_ensure(date) to service_role;
