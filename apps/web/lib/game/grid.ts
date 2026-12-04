import "server-only";
import { GRID_RULES, type GameErrorCode, type GridGuessResult, type GridPlayerOption, type GridState } from "@checkthevar/shared";
import { todayInSpain } from "@/lib/dates";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { GameError } from "./service";

/**
 * Grid diario. La BD (funciones grid_*) genera la cuadrícula, corrige cada intento y cierra la
 * partida; aquí solo se pasan los valores de GRID_RULES (scoring) y se traducen los errores.
 */

const SQL_ERRORS: Record<string, [GameErrorCode, number]> = {
  invalid_input: ["invalid_input", 400],
  session_closed: ["session_closed", 409],
  session_not_found: ["session_not_found", 404],
  cell_filled: ["cell_filled", 409],
  player_used: ["player_used", 409],
  invalid_player: ["invalid_player", 400],
  grid_unavailable: ["grid_unavailable", 503],
};

async function rpc<T>(fn: string, args: Record<string, unknown>): Promise<T> {
  const { data, error } = await getSupabaseAdmin().rpc(fn, args);
  if (error) {
    const known = SQL_ERRORS[error.message];
    if (known) throw new GameError(known[0], known[1]);
    console.error(`[grid] ${fn} falló:`, error.message);
    throw new GameError("server_error", 500);
  }
  return data as T;
}

const scoring = { p_points_cell: GRID_RULES.pointsPerCell, p_perfect_bonus: GRID_RULES.perfectBonus };

export function getGridState(userId: string): Promise<GridState> {
  return rpc<GridState>("grid_state", { p_user: userId, p_date: todayInSpain() });
}

export function gridGuess(userId: string, cell: number, playerId: number): Promise<GridGuessResult> {
  return rpc<GridGuessResult>("grid_guess", {
    p_user: userId,
    p_date: todayInSpain(),
    p_cell: cell,
    p_player: playerId,
    p_guesses: GRID_RULES.guesses,
    ...scoring,
  });
}

export async function gridGiveUp(userId: string): Promise<void> {
  await rpc("grid_give_up", { p_user: userId, p_date: todayInSpain(), ...scoring });
}

export function gridSearch(q: string): Promise<GridPlayerOption[]> {
  return rpc<GridPlayerOption[]>("grid_search", { p_q: q });
}
