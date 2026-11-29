"use client";

import { usePathname } from "next/navigation";
import { LOCALES, LOCALE_NAMES, LOCALE_PARAM } from "@/lib/i18n/config";
import { useI18n } from "./I18nProvider";

/**
 * Selector de idioma. Enlace normal (no <Link>) a la misma página con ?idioma=xx: el proxy
 * guarda la preferencia en una cookie y redirige a la URL de ese idioma.
 */
export function LanguageSwitcher({ wide = false }: { wide?: boolean }) {
  const { lang, t } = useI18n();
  const pathname = usePathname();
  return (
    <nav aria-label={t.nav.language} className={`flex items-center gap-1 ${wide ? "" : "text-xs"}`}>
      {LOCALES.map((l) => (
        <a
          key={l}
          href={`${pathname}?${LOCALE_PARAM}=${l}`}
          hrefLang={l}
          lang={l}
          aria-current={l === lang ? "true" : undefined}
          title={LOCALE_NAMES[l]}
          className={`rounded-md px-2 py-1 font-bold uppercase transition ${
            l === lang ? "bg-surface text-text ring-1 ring-line" : "text-muted hover:text-text"
          } ${wide ? "flex-1 py-2.5 text-center text-sm normal-case" : ""}`}
        >
          {wide ? LOCALE_NAMES[l] : l}
        </a>
      ))}
    </nav>
  );
}
