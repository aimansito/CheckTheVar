"use server";

import { DIFFICULTY_LEVELS, createLeagueSchema, difficultySchema, joinLeagueSchema } from "@checkthevar/shared";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { currentUserId } from "@/lib/leagues";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { DEFAULT_LOCALE, isLocale, localePath, type Locale } from "@/lib/i18n/config";

/** error / info / fieldErrors: códigos que traduce el formulario (ver translateMessage). */
export type FormState = { error?: string; fieldErrors?: Record<string, string>; info?: string; vars?: Record<string, string> };

/** Errores de la BD que tienen texto propio; el resto cae en un mensaje genérico. */
const KNOWN = new Set(["league_not_found", "league_full", "league_limit", "not_member", "invalid_input"]);

function formLang(form: FormData): Locale {
  const v = form.get("lang");
  return isLocale(v) ? v : DEFAULT_LOCALE;
}

function firstErrors(issues: { path: PropertyKey[]; message: string }[]) {
  const out: Record<string, string> = {};
  for (const i of issues) out[String(i.path[0] ?? "form")] ??= i.message;
  return out;
}

async function requireUser(lang: Locale): Promise<string> {
  const userId = await currentUserId();
  if (!userId) redirect(localePath(lang, "/entrar?next=/ligas"));
  return userId;
}

export async function createLeague(_prev: FormState, form: FormData): Promise<FormState> {
  const lang = formLang(form);
  const userId = await requireUser(lang);
  const parsed = createLeagueSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { fieldErrors: firstErrors(parsed.error.issues) };
  if (!(await rateLimit(`league-create:${userId}`, 10, 3600)).ok) return { error: "too_many_created" };

  const d = DIFFICULTY_LEVELS[parsed.data.difficulty];
  const { data, error } = await getSupabaseAdmin().rpc("league_create", {
    p_user: userId,
    p_name: parsed.data.name,
    p_format: parsed.data.format,
    p_level: parsed.data.difficulty,
    p_min: d.min,
    p_max: d.max,
    p_old: d.oldEra,
  });
  if (error) return { error: KNOWN.has(error.message) ? error.message : "create_failed" };
  redirect(localePath(lang, `/ligas/${data}?nueva=1`));
}

export async function joinLeague(_prev: FormState, form: FormData): Promise<FormState> {
  const lang = formLang(form);
  const userId = await requireUser(lang);
  const parsed = joinLeagueSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { fieldErrors: firstErrors(parsed.error.issues) };
  // Frena el probar códigos a ciegas.
  if (!(await rateLimit(`league-join:${await clientIp()}`, 20, 3600)).ok) return { error: "too_many_attempts" };

  const { data, error } = await getSupabaseAdmin().rpc("league_join", { p_user: userId, p_code: parsed.data.code });
  if (error) return { error: KNOWN.has(error.message) ? error.message : "join_failed" };
  redirect(localePath(lang, `/ligas/${data}`));
}

export async function leaveLeague(form: FormData): Promise<void> {
  const lang = formLang(form);
  const userId = await requireUser(lang);
  const leagueId = Number(form.get("leagueId"));
  if (!Number.isInteger(leagueId) || leagueId <= 0) redirect(localePath(lang, "/ligas"));
  const { error } = await getSupabaseAdmin().rpc("league_leave", { p_user: userId, p_league: leagueId });
  if (error && error.message !== "not_member") console.error("[ligas] league_leave:", error.message);
  revalidatePath("/[lang]/ligas", "page");
  redirect(localePath(lang, "/ligas"));
}

export async function updateDifficulty(_prev: FormState, form: FormData): Promise<FormState> {
  const userId = await currentUserId();
  if (!userId) redirect(localePath(formLang(form), "/entrar"));
  const parsed = difficultySchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: "pick_level" };
  const { error } = await getSupabaseAdmin().rpc("user_set_difficulty", { p_user: userId, p_level: parsed.data.difficulty });
  if (error) return { error: "save_failed" };
  revalidatePath("/[lang]/perfil", "page");
  return { info: "level_saved", vars: { level: parsed.data.difficulty } };
}
