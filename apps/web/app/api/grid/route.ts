import { connection } from "next/server";
import { getGridState } from "@/lib/game/grid";
import { requireGridUser } from "@/lib/game/grid-http";
import { errorResponse, json } from "@/lib/game/http";

/** GET /api/grid → Grid de hoy y la partida del usuario (sin respuestas hasta terminar). */
export async function GET() {
  // Siempre por petición: depende de la sesión del usuario y del día (no se prerenderiza).
  await connection();
  try {
    return json(await getGridState(await requireGridUser()));
  } catch (err) {
    return errorResponse(err);
  }
}
