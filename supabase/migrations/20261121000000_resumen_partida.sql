-- Resumen de la partida: además de los totales, devuelve cada pregunta YA RESPONDIDA con la
-- respuesta del jugador y la correcta. Solo las respondidas: su solución ya se mostró en el
-- veredicto, así que no se filtra nada nuevo (una pregunta mostrada sin responder no sale).

create or replace function public.game_summary(p_session uuid, p_user uuid, p_guest uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_s game_sessions;
  v_mode text;
begin
  v_s := _game_owned_session(p_session, p_user, p_guest);
  select slug into v_mode from game_modes where id = v_s.game_mode_id;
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
