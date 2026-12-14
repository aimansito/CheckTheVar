import "server-only";
import { cacheLife } from "next/cache";
import type { Locale } from "@/lib/i18n/config";
import { getSupabaseAdmin } from "@/lib/supabase/admin";

/** Pregunta publicada en la web (estado 'public'): ya no sale en el juego. */
export type PublicQuestion = {
  id: number;
  difficulty: number;
  prompt: string;
  explanation: string | null;
  options: string[];
  answer: string;
};

/**
 * Preguntas públicas de un tema. Se guardan en caché unas horas: las páginas /preguntas se
 * generan de antemano y se sirven como HTML estático (rápido para usuarios y buscadores).
 */
export async function getTopicQuestions(category: string, lang: Locale): Promise<PublicQuestion[]> {
  "use cache";
  cacheLife("hours");
  try {
    const { data, error } = await getSupabaseAdmin().rpc("public_questions", { p_category: category, p_lang: lang });
    if (error) throw new Error(error.message);
    return (data ?? []) as PublicQuestion[];
  } catch (err) {
    return degraded("public_questions", err, []);
  }
}

/** Nº de preguntas públicas por categoría. */
export async function getTopicCounts(): Promise<Record<string, number>> {
  "use cache";
  cacheLife("hours");
  try {
    const { data, error } = await getSupabaseAdmin().rpc("public_question_topics");
    if (error) throw new Error(error.message);
    return (data ?? {}) as Record<string, number>;
  } catch (err) {
    return degraded("public_question_topics", err, {});
  }
}

/**
 * Si la BD falla (p. ej. se despliega antes de aplicar la migración que crea estas funciones),
 * la página se genera sin preguntas en vez de tumbar toda la compilación, y ese resultado solo
 * se guarda unos minutos para que las preguntas aparezcan en cuanto la BD responda.
 */
function degraded<T>(fn: string, err: unknown, empty: T): T {
  cacheLife("minutes");
  console.error(`[preguntas] ${fn} falló (la página sale sin preguntas):`, err instanceof Error ? err.message : err);
  return empty;
}
