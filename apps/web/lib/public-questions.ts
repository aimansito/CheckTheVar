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
  const { data, error } = await getSupabaseAdmin().rpc("public_questions", { p_category: category, p_lang: lang });
  if (error) throw new Error(`public_questions: ${error.message}`);
  return (data ?? []) as PublicQuestion[];
}

/** Nº de preguntas públicas por categoría. */
export async function getTopicCounts(): Promise<Record<string, number>> {
  "use cache";
  cacheLife("hours");
  const { data, error } = await getSupabaseAdmin().rpc("public_question_topics");
  if (error) throw new Error(`public_question_topics: ${error.message}`);
  return (data ?? {}) as Record<string, number>;
}
