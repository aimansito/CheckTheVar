import { gridGuessSchema } from "@checkthevar/shared";
import { gridGuess } from "@/lib/game/grid";
import { requireGridUser } from "@/lib/game/grid-http";
import { assertRateLimit, errorResponse, json, readJson } from "@/lib/game/http";
import { GameError } from "@/lib/game/service";
import { LIMITS } from "@/lib/rate-limit";

/** POST /api/grid/guess { cell, playerId } → ¿cumple fila y columna? Gasta un intento. */
export async function POST(request: Request) {
  try {
    const parsed = gridGuessSchema.safeParse(await readJson(request));
    if (!parsed.success) throw new GameError("invalid_input", 400);
    const userId = await requireGridUser();
    await assertRateLimit(`grid-guess:${userId}`, LIMITS.gridGuessPerUser);
    return json(await gridGuess(userId, parsed.data.cell, parsed.data.playerId));
  } catch (err) {
    return errorResponse(err);
  }
}
