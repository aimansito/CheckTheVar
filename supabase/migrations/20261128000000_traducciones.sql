-- Idiomas: traducciones de preguntas con revisión antes de publicarse.
--
-- Las tablas que usa el juego (question_translations, question_option_translations,
-- question_clues) solo reciben traducciones APROBADAS. Hasta entonces, cada traducción vive
-- como borrador en question_translation_drafts y el juego muestra la pregunta en español
-- (las funciones game_* ya hacen ese respaldo).

create table public.question_translation_drafts (
  question_id  bigint not null references public.questions(id) on delete cascade,
  language     text not null check (language in ('en', 'pt')),
  prompt       text not null,
  explanation  text,
  -- [{"option_id": 123, "label": "Spain"}]
  options      jsonb not null default '[]'::jsonb,
  -- [{"position": 1, "clue": "Born in Zadar"}]
  clues        jsonb not null default '[]'::jsonb,
  status       text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  source       text not null default 'manual',      -- 'claude', 'manual'…
  note         text,                                 -- nota de revisión
  created_at   timestamptz not null default now(),
  reviewed_at  timestamptz,
  reviewed_by  uuid references public.users(id),
  primary key (question_id, language)
);

create index question_translation_drafts_status on public.question_translation_drafts (language, status, question_id);

-- Solo el servidor (service_role) la toca: RLS activado y sin políticas.
alter table public.question_translation_drafts enable row level security;

-- Copia un borrador a las tablas del juego y lo marca como aprobado.
create or replace function public.admin_translation_approve(p_question bigint, p_lang text, p_admin uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  d question_translation_drafts;
begin
  select * into d from question_translation_drafts
  where question_id = p_question and language = p_lang for update;
  if d.question_id is null then
    raise exception 'draft_not_found';
  end if;

  insert into question_translations (question_id, language, prompt, explanation)
  values (d.question_id, d.language, d.prompt, d.explanation)
  on conflict (question_id, language) do update set prompt = excluded.prompt, explanation = excluded.explanation;

  -- Solo opciones de esta pregunta (por si el JSON trae un id ajeno).
  insert into question_option_translations (option_id, language, label)
  select (o->>'option_id')::bigint, d.language, o->>'label'
  from jsonb_array_elements(d.options) o
  join question_options qo on qo.id = (o->>'option_id')::bigint and qo.question_id = d.question_id
  where coalesce(o->>'label', '') <> ''
  on conflict (option_id, language) do update set label = excluded.label;

  insert into question_clues (question_id, position, language, clue)
  select d.question_id, (c->>'position')::smallint, d.language, c->>'clue'
  from jsonb_array_elements(d.clues) c
  where coalesce(c->>'clue', '') <> ''
  on conflict (question_id, position, language) do update set clue = excluded.clue;

  update question_translation_drafts
  set status = 'approved', reviewed_at = now(), reviewed_by = p_admin
  where question_id = d.question_id and language = d.language;
end $$;

-- Lista de borradores con el original en español al lado, para revisar.
create or replace function public.admin_translations(p_lang text, p_status text, p_limit int, p_offset int)
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select jsonb_build_object(
    'total', (select count(*) from question_translation_drafts where language = p_lang and status = p_status),
    'counts', (select coalesce(jsonb_object_agg(status, n), '{}'::jsonb) from (
                 select status, count(*) n from question_translation_drafts where language = p_lang group by status) c),
    'untranslated', (select count(*) from questions q
                     where q.status = 'published'
                       and not exists (select 1 from question_translation_drafts d where d.question_id = q.id and d.language = p_lang)),
    'rows', coalesce((
      select jsonb_agg(r order by r.id)
      from (
        select d.question_id as id, d.prompt, d.explanation, d.options, d.clues, d.source, d.note, d.created_at,
               t.prompt as "promptEs", t.explanation as "explanationEs",
               (select coalesce(jsonb_agg(jsonb_build_object('option_id', o.id, 'label', ot.label, 'isCorrect', o.is_correct)
                                          order by o.id), '[]'::jsonb)
                from question_options o
                left join question_option_translations ot on ot.option_id = o.id and ot.language = 'es'
                where o.question_id = d.question_id) as "optionsEs",
               (select coalesce(jsonb_agg(jsonb_build_object('position', c.position, 'clue', c.clue) order by c.position), '[]'::jsonb)
                from question_clues c where c.question_id = d.question_id and c.language = 'es') as "cluesEs"
        from question_translation_drafts d
        left join question_translations t on t.question_id = d.question_id and t.language = 'es'
        where d.language = p_lang and d.status = p_status
        order by d.question_id
        limit least(greatest(p_limit, 1), 100) offset greatest(p_offset, 0)
      ) r
    ), '[]'::jsonb))
$$;

-- Exportar para traducir: preguntas publicadas sin borrador en ese idioma, con todo su texto.
create or replace function public.translation_export(p_lang text, p_limit int)
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(jsonb_agg(x order by x.question_id), '[]'::jsonb)
  from (
    select q.id as question_id, t.prompt, t.explanation,
           (select coalesce(jsonb_agg(jsonb_build_object('option_id', o.id, 'label', ot.label) order by o.id), '[]'::jsonb)
            from question_options o
            join question_option_translations ot on ot.option_id = o.id and ot.language = 'es'
            where o.question_id = q.id) as options,
           (select coalesce(jsonb_agg(jsonb_build_object('position', c.position, 'clue', c.clue) order by c.position), '[]'::jsonb)
            from question_clues c where c.question_id = q.id and c.language = 'es') as clues
    from questions q
    join question_translations t on t.question_id = q.id and t.language = 'es'
    where q.status = 'published'
      and not exists (select 1 from question_translation_drafts d where d.question_id = q.id and d.language = p_lang)
    order by q.id
    limit least(greatest(p_limit, 1), 2000)
  ) x
$$;

do $$
declare f text;
begin
  foreach f in array array[
    'admin_translation_approve(bigint, text, uuid)',
    'admin_translations(text, text, int, int)',
    'translation_export(text, int)'
  ] loop
    execute format('revoke all on function public.%s from public, anon, authenticated', f);
    execute format('grant execute on function public.%s to service_role', f);
  end loop;
end $$;

-- ---------------------------------------------------------------------
-- Resumen de la partida en el idioma del jugador (antes, siempre en español).
-- Cambia la firma: se borra la anterior y game_abandon sigue llamando a la nueva (p_lang = 'es').
-- ---------------------------------------------------------------------
drop function if exists public.game_summary(uuid, uuid, uuid);

create function public.game_summary(p_session uuid, p_user uuid, p_guest uuid, p_lang text default 'es')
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
               'prompt', coalesce(t.prompt, t_es.prompt),
               'yourAnswer', case
                 when a.answer_text is not null then a.answer_text
                 when a.choice is not null then (select o.label from _game_options(v_s.id, a.question_id, p_lang) o
                                                 where o.letter = a.choice)
               end,
               'correctAnswer', (select o.label from _game_options(v_s.id, a.question_id, p_lang) o
                                 where o.is_correct limit 1),
               'isCorrect', coalesce(a.is_correct, false),
               'timedOut', a.choice is null and a.answer_text is null,
               'points', a.points)
             order by a.position)
      from session_answers a
      left join question_translations t    on t.question_id = a.question_id and t.language = p_lang
      left join question_translations t_es on t_es.question_id = a.question_id and t_es.language = 'es'
      where a.session_id = v_s.id and a.session_started = v_s.started_at and a.answered_at is not null
    ), '[]'::jsonb));
end $$;

revoke all on function public.game_summary(uuid, uuid, uuid, text) from public, anon, authenticated;
grant execute on function public.game_summary(uuid, uuid, uuid, text) to service_role;
