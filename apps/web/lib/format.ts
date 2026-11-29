import { DIFFICULTY_LEVELS, type DifficultyLevel } from "@checkthevar/shared";

/** "lun 16 nov, 0:00" en hora de España (las jornadas cierran el lunes a medianoche). */
export function formatWhen(iso: string | null | undefined, tag = "es-ES"): string {
  if (!iso) return "";
  return new Date(iso).toLocaleString(tag, {
    timeZone: "Europe/Madrid",
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  });
}

/** Solo para el panel (en español). En la web, usar t.levels.label. */
export const levelLabel = (d: string | null | undefined) =>
  d && d in DIFFICULTY_LEVELS ? `Nivel ${DIFFICULTY_LEVELS[d as DifficultyLevel].name}` : "";
