import { connection } from "next/server";
import { gridSearchSchema } from "@checkthevar/shared";
import { gridSearch } from "@/lib/game/grid";
import { requireGridUser } from "@/lib/game/grid-http";
import { assertRateLimit, errorResponse, json } from "@/lib/game/http";
import { LIMITS } from "@/lib/rate-limit";

/**
 * GET /api/grid/players?q=mes → jugadores que encajan con el texto. Lista todos los jugadores
 * válidos del Grid, no solo los que encajan en una casilla: no da pistas de la respuesta.
 */
export async function GET(request: Request) {
  await connection(); // por petición: nunca se prerenderiza
  try {
    const parsed = gridSearchSchema.safeParse({ q: new URL(request.url).searchParams.get("q") ?? "" });
    if (!parsed.success) return json([]);
    const userId = await requireGridUser();
    await assertRateLimit(`grid-search:${userId}`, LIMITS.gridSearchPerUser);
    return json(await gridSearch(parsed.data.q));
  } catch (err) {
    return errorResponse(err);
  }
}
