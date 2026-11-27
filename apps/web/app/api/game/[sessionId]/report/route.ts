import { reportQuestionSchema } from "@checkthevar/shared";
import { resolvePlayer } from "@/lib/game/player";
import { GameError, reportQuestion } from "@/lib/game/service";
import { assertRateLimit, errorResponse, json, parseSessionId, readJson } from "@/lib/game/http";
import { LIMITS } from "@/lib/rate-limit";

/** POST /api/game/:sessionId/report { position, reason, comment? } → reporta una pregunta ya respondida. */
export async function POST(request: Request, ctx: RouteContext<"/api/game/[sessionId]/report">) {
  try {
    const sessionId = await parseSessionId(ctx.params);
    const parsed = reportQuestionSchema.safeParse(await readJson(request));
    if (!parsed.success) throw new GameError("invalid_input", 400);
    await assertRateLimit(`report:${sessionId}`, LIMITS.reportPerSession);

    const player = await resolvePlayer({ createGuest: false });
    if (!player) throw new GameError("session_not_found", 404);

    return json(await reportQuestion(sessionId, player, parsed.data));
  } catch (err) {
    return errorResponse(err);
  }
}
