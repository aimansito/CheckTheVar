-- Nuevo estado de pregunta: 'public'. Son preguntas publicadas en la web con su respuesta
-- (páginas /preguntas/<tema>, para buscadores). Quedan FUERA del juego: todas las funciones
-- de partida solo sirven preguntas 'published', así que no se pueden usar para hacer trampas.
-- Va en su propia migración: un valor nuevo de enum no se puede usar en la misma transacción.
alter type public.question_status add value if not exists 'public';
