import "server-only";
import { resolvePlayer } from "./player";
import { GameError } from "./service";

/** El Grid es solo con cuenta: devuelve el id del usuario o lanza account_required (401). */
export async function requireGridUser(): Promise<string> {
  const player = await resolvePlayer({ createGuest: false });
  if (!player || player.kind !== "user") throw new GameError("account_required", 401);
  return player.userId;
}
