/** Fechas del juego: el reto diario cambia a medianoche de España. */
export function todayInSpain(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Madrid" }).format(new Date());
}

/** Día anterior a una fecha AAAA-MM-DD. */
export function previousDay(date: string): string {
  const d = new Date(`${date}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() - 1);
  return d.toISOString().slice(0, 10);
}

/**
 * Racha del reto diario tal y como debe verse hoy. En la BD solo se actualiza al jugar, así que
 * si el último reto es de antes de ayer la racha ya está rota aunque siga guardada.
 */
export function dailyStreakToday(currentStreak: number, lastDailyDate: string | null) {
  const today = todayInSpain();
  const playedToday = lastDailyDate === today;
  const alive = playedToday || lastDailyDate === previousDay(today);
  return { streak: alive ? currentStreak : 0, playedToday };
}
