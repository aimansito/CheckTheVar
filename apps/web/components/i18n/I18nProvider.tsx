"use client";

import { createContext, useContext } from "react";
import { LOCALE_TAGS, localePath, type Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/dictionaries/es";

type I18n = { lang: Locale; t: Dictionary; href: (path: string) => string; tag: string };

const Ctx = createContext<I18n | null>(null);

/** Da a los componentes de cliente el idioma y sus textos (el diccionario llega del servidor). */
export function I18nProvider({ lang, dict, children }: { lang: Locale; dict: Dictionary; children: React.ReactNode }) {
  return <Ctx.Provider value={{ lang, t: dict, href: (p) => localePath(lang, p), tag: LOCALE_TAGS[lang] }}>{children}</Ctx.Provider>;
}

export function useI18n(): I18n {
  const v = useContext(Ctx);
  if (!v) throw new Error("useI18n fuera de I18nProvider");
  return v;
}
