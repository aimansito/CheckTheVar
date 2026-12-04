import { getGridState, gridGiveUp } from "@/lib/game/grid";
import { requireGridUser } from "@/lib/game/grid-http";
import { errorResponse, json } from "@/lib/game/http";

/** POST /api/grid/surrender → cierra el Grid de hoy con lo acertado y devuelve el estado final. */
export async function POST() {
  try {
    const userId = await requireGridUser();
    await gridGiveUp(userId);
    return json(await getGridState(userId));
  } catch (err) {
    return errorResponse(err);
  }
}
