import "server-only";
import { DEFAULT_LOCALE, isLocale, type Locale } from "./config";
import en from "./dictionaries/en";
import es, { type Dictionary } from "./dictionaries/es";
import pt from "./dictionaries/pt";

export * from "./config";
export type { Dictionary };

const DICTIONARIES: Record<Locale, Dictionary> = { es, en, pt };

export function getDictionary(lang: Locale): Dictionary {
  return DICTIONARIES[lang];
}

/** Idioma de los parámetros de la ruta ([lang]). Cualquier valor raro cae en español. */
export async function langFromParams(params: Promise<{ lang: string }>): Promise<Locale> {
  const { lang } = await params;
  return isLocale(lang) ? lang : DEFAULT_LOCALE;
}

/** Traduce un mensaje de validación (los de zod están en español en el paquete compartido). */
export function tValidation(t: Dictionary, msg: string): string {
  return t.validation[msg] ?? msg;
}
