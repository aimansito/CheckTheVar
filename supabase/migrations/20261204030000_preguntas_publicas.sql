-- Páginas de preguntas por tema (SEO): 20 preguntas por tema pasan a 'public'.
-- Se publican con su respuesta y dejan de salir en el juego (solo se juegan las 'published').
--
-- Temas: mundial, champions, eurocopa, premios (Balón de Oro), fichajes y leyendas.
-- Se eligen preguntas tipo test con dato explicativo, preferiblemente de dificultad 1–3, y se
-- excluyen las que están en un reto diario de hoy en adelante o en una jornada sin cerrar.

with eligible as (
  select q.id, c.slug,
         row_number() over (partition by c.slug order by (q.difficulty > 3), md5(q.id::text)) as rn
  from questions q
  join question_categories c on c.id = q.category_id
  join question_translations t on t.question_id = q.id and t.language = 'es' and coalesce(t.explanation, '') <> ''
  where q.status = 'published'
    and q.kind = 'quiz'
    and c.slug in ('mundial', 'champions', 'eurocopa', 'premios', 'fichajes', 'leyendas')
    and (select count(*) from question_options o where o.question_id = q.id) >= 3
    and not exists (select 1 from daily_challenge_questions dq join daily_challenges dc on dc.id = dq.challenge_id
                    where dq.question_id = q.id and dc.challenge_date >= (now() at time zone 'Europe/Madrid')::date)
    and not exists (select 1 from matchday_questions mq join matchdays m on m.id = mq.matchday_id
                    where mq.question_id = q.id and m.status <> 'closed')
)
update questions q set status = 'public', review_note = coalesce(review_note || ' · ', '') || 'Publicada en /preguntas (fuera del juego)'
from eligible e
where e.id = q.id and e.rn <= 20;

-- Preguntas públicas de un tema, en el idioma pedido (con respaldo en español).
create or replace function public.public_questions(p_category text, p_lang text)
returns jsonb language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(x order by x.difficulty, x.id), '[]'::jsonb)
  from (
    select q.id, q.difficulty,
           coalesce(t.prompt, t_es.prompt) as prompt,
           coalesce(t.explanation, t_es.explanation) as explanation,
           (select jsonb_agg(coalesce(ot.label, ot_es.label) order by md5(o.id::text))
            from question_options o
            left join question_option_translations ot    on ot.option_id = o.id and ot.language = p_lang
            left join question_option_translations ot_es on ot_es.option_id = o.id and ot_es.language = 'es'
            where o.question_id = q.id) as options,
           (select coalesce(ot.label, ot_es.label)
            from question_options o
            left join question_option_translations ot    on ot.option_id = o.id and ot.language = p_lang
            left join question_option_translations ot_es on ot_es.option_id = o.id and ot_es.language = 'es'
            where o.question_id = q.id and o.is_correct limit 1) as answer
    from questions q
    join question_categories c on c.id = q.category_id
    left join question_translations t    on t.question_id = q.id and t.language = p_lang
    left join question_translations t_es on t_es.question_id = q.id and t_es.language = 'es'
    where q.status = 'public' and c.slug = p_category
  ) x
$$;

-- Cuántas preguntas públicas hay por tema (para el índice /preguntas).
create or replace function public.public_question_topics()
returns jsonb language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_object_agg(slug, n), '{}'::jsonb)
  from (select c.slug, count(*) n from questions q join question_categories c on c.id = q.category_id
        where q.status = 'public' group by c.slug) x
$$;

revoke all on function public.public_questions(text, text) from public, anon, authenticated;
revoke all on function public.public_question_topics() from public, anon, authenticated;
grant execute on function public.public_questions(text, text) to service_role;
grant execute on function public.public_question_topics() to service_role;
