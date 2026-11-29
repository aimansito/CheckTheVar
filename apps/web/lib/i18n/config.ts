/** Idiomas de la web. El español va sin prefijo (/jugar); el resto, con él (/en/jugar). */
export const LOCALES = ["es", "en", "pt"] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "es";

/** Cookie con el idioma elegido: si es en/pt, las URLs sin prefijo redirigen a ese idioma. */
export const LOCALE_COOKIE = "ctv_lang";
/** Parámetro del selector de idioma (?idioma=en): fija la cookie y lleva a la URL limpia. */
export const LOCALE_PARAM = "idioma";

export const LOCALE_NAMES: Record<Locale, string> = { es: "Español", en: "English", pt: "Português" };
/** Etiqueta para <html lang>, hreflang y formato de números y fechas. */
export const LOCALE_TAGS: Record<Locale, string> = { es: "es-ES", en: "en-GB", pt: "pt-BR" };

export const isLocale = (v: unknown): v is Locale => typeof v === "string" && (LOCALES as readonly string[]).includes(v);

/** Ruta interna (siempre en español, "/jugar") → ruta del idioma ("/en/jugar"). */
export function localePath(lang: Locale, path: string): string {
  if (lang === DEFAULT_LOCALE) return path;
  return path === "/" ? `/${lang}` : `/${lang}${path}`;
}

/** Quita el prefijo de idioma de una ruta: "/en/jugar" → { lang: "en", path: "/jugar" }. */
export function splitLocale(pathname: string): { lang: Locale; path: string; prefixed: boolean } {
  const first = pathname.split("/")[1];
  if (isLocale(first) && first !== DEFAULT_LOCALE) {
    return { lang: first, path: pathname.slice(first.length + 1) || "/", prefixed: true };
  }
  return { lang: DEFAULT_LOCALE, path: pathname, prefixed: false };
}

/** Rellena variables "{n}" de un texto. */
export function fmt(text: string, vars: Record<string, string | number>): string {
  return text.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m));
}
