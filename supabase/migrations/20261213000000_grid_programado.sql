-- El Grid de mañana se genera cada noche (como el reto diario): el primer jugador del día no
-- espera a que se genere (tarda entre 0,5 y 4 s). Si pg_cron no está disponible, se sigue
-- generando con la primera visita, como hasta ahora.
do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.schedule('ctv-grid', '10 22 * * *',
      $job$select public.grid_ensure(public.game_today() + 1)$job$);
  end if;
end $$;
