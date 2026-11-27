-- Compartir resultado, ranking del reto diario y reportes de preguntas desde el juego.

-- ---------------------------------------------------------------------
-- 1) Reportes desde la partida (registrados e invitados), uno por pregunta y jugador.
-- ---------------------------------------------------------------------
alter table public.question_reports
  add column guest_id   uuid references public.guest_sessions(id) on delete set null,
  add column session_id uuid;

create unique index question_reports_one_per_user
  on public.question_reports (question_id, user_id) where user_id is not null;
create unique index question_reports_one_per_guest
  on public.question_reports (question_id, guest_id) where guest_id is not null;

-- Solo se puede reportar una pregunta YA RESPONDIDA de una partida propia: así no sirve
-- para averiguar nada ni para reportar preguntas al azar.
create or replace function public.game_report(
  p_session uuid, p_user uuid, p_guest uuid, p_position int, p_reason text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_s game_sessions;
  v_question bigint;
begin
  v_s := _game_owned_session(p_session, p_user, p_guest);
  select question_id into v_question from session_answers
  where session_id = v_s.id and session_started = v_s.started_at
    and position = p_position and answered_at is not null;
  if v_question is null then
    raise exception 'question_not_shown';
  end if;

  insert into question_reports (question_id, user_id, guest_id, session_id, reason)
  values (v_question, p_user, case when p_user is null then p_guest end, v_s.id, left(p_reason, 400))
  on conflict do nothing;  -- ya lo había reportado: no se duplica

  return jsonb_build_object('reported', true);
end $$;

revoke all on function public.game_report(uuid, uuid, uuid, int, text) from public, anon, authenticated;
grant execute on function public.game_report(uuid, uuid, uuid, int, text) to service_role;

-- ---------------------------------------------------------------------
-- 2) Ranking del reto diario (solo registrados; los invitados no tienen nombre).
-- ---------------------------------------------------------------------
create index if not exists game_sessions_challenge_score
  on public.game_sessions (challenge_id, score desc) where challenge_id is not null;

-- Número del reto: días desde el primer reto diario (#1 = el primero).
create or replace function public._daily_number(p_date date)
returns int
language sql
stable
security definer
set search_path = public
as $$
  select (p_date - min(dc.challenge_date))::int + 1
  from daily_challenges dc join game_modes m on m.id = dc.game_mode_id
  where m.slug = 'daily'
$$;

-- p_scope: 'global' o 'friends' (miembros de tus ligas + tú).
create or replace function public.daily_leaderboard(p_date date, p_user uuid, p_scope text, p_limit int default 50)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_challenge bigint;
  v_result jsonb;
begin
  select dc.id into v_challenge
  from daily_challenges dc join game_modes m on m.id = dc.game_mode_id
  where m.slug = 'daily' and dc.challenge_date = p_date;

  with players as (
    select s.user_id, u.username, s.score, s.correct_count, s.finished_at
    from game_sessions s
    join users u on u.id = s.user_id and u.deleted_at is null
    where s.challenge_id = v_challenge
      and s.status = 'finished'
      and s.user_id is not null
      -- poda de particiones: las partidas del reto empiezan ese día (hora de España)
      and s.started_at >= (p_date - 1)::timestamptz and s.started_at < (p_date + 2)::timestamptz
      and (p_scope <> 'friends' or s.user_id = p_user or s.user_id in (
            select lm2.user_id from league_members lm1
            join league_members lm2 on lm2.league_id = lm1.league_id
            where lm1.user_id = p_user))
  ),
  ranked as (
    select *, rank() over (order by score desc) as pos,
           row_number() over (order by score desc, correct_count desc, finished_at asc) as ord
    from players
  )
  select jsonb_build_object(
    'date', p_date,
    'number', _daily_number(p_date),
    'total', (select count(*) from ranked),
    'me', (select jsonb_build_object('position', pos, 'score', score, 'correct', correct_count)
           from ranked where user_id = p_user),
    'rows', coalesce((select jsonb_agg(jsonb_build_object(
                        'position', pos, 'username', username, 'score', score,
                        'correct', correct_count, 'isMe', user_id = p_user) order by ord)
                      from ranked where ord <= least(greatest(p_limit, 1), 100)), '[]'::jsonb))
  into v_result;
  return v_result;
end $$;

revoke all on function public.daily_leaderboard(date, uuid, text, int) from public, anon, authenticated;
grant execute on function public.daily_leaderboard(date, uuid, text, int) to service_role;

-- ---------------------------------------------------------------------
-- 3) Resumen: añade el número del reto y tu puesto en el ranking de hoy.
-- ---------------------------------------------------------------------
create or replace function public.game_summary(p_session uuid, p_user uuid, p_guest uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_s game_sessions;
  v_mode text;
  v_date date;
begin
  v_s := _game_owned_session(p_session, p_user, p_guest);
  select slug into v_mode from game_modes where id = v_s.game_mode_id;
  select challenge_date into v_date from daily_challenges where id = v_s.challenge_id;
  return jsonb_build_object(
    'sessionId', v_s.id, 'mode', v_mode, 'status', v_s.status, 'difficulty', v_s.difficulty,
    'score', v_s.score, 'correctCount', v_s.correct_count,
    'total', _game_session_total(v_s),
    'answered', (select count(*) from session_answers
                 where session_id = v_s.id and session_started = v_s.started_at and answered_at is not null),
    'pendingPoints', (select pending_points from guest_sessions where id = v_s.guest_id),
    'streak', (select current_streak from user_stats where user_id = v_s.user_id),
    'leagueId', (select ls.league_id from matchdays md join league_seasons ls on ls.id = md.league_season_id
                 where md.id = v_s.matchday_id),
    'bestScore', (select best_score from user_mode_stats
                  where user_id = v_s.user_id and game_mode_id = v_s.game_mode_id),
    'isBest', v_s.user_id is not null and v_s.matchday_id is null and v_s.status <> 'started' and v_s.score > 0
              and v_s.score >= coalesce((select best_score from user_mode_stats
                                         where user_id = v_s.user_id and game_mode_id = v_s.game_mode_id), 0),
    'challengeNumber', case when v_date is not null then _daily_number(v_date) end,
    'dailyRank', case when v_date is not null and v_s.user_id is not null and v_s.status = 'finished' then (
      select jsonb_build_object(
        'position', 1 + count(*) filter (where s.score > v_s.score),
        'total', count(*))
      from game_sessions s
      where s.challenge_id = v_s.challenge_id and s.status = 'finished' and s.user_id is not null
        and s.started_at >= (v_date - 1)::timestamptz and s.started_at < (v_date + 2)::timestamptz) end,
    'answers', coalesce((
      select jsonb_agg(jsonb_build_object(
               'position', a.position,
               'prompt', t.prompt,
               'yourAnswer', case
                 when a.answer_text is not null then a.answer_text
                 when a.choice is not null then (select o.label from _game_options(v_s.id, a.question_id, 'es') o
                                                 where o.letter = a.choice)
               end,
               'correctAnswer', (select o.label from _game_options(v_s.id, a.question_id, 'es') o
                                 where o.is_correct limit 1),
               'isCorrect', coalesce(a.is_correct, false),
               'timedOut', a.choice is null and a.answer_text is null,
               'points', a.points)
             order by a.position)
      from session_answers a
      left join question_translations t on t.question_id = a.question_id and t.language = 'es'
      where a.session_id = v_s.id and a.session_started = v_s.started_at and a.answered_at is not null
    ), '[]'::jsonb));
end $$;
