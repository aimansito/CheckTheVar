"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { CheckIcon, ChevronDownIcon, GlobeIcon } from "@/components/icons";
import { LOCALES, LOCALE_NAMES, LOCALE_PARAM } from "@/lib/i18n/config";
import { useI18n } from "./I18nProvider";

/**
 * Selector de idioma. Los enlaces son <a> normales (no <Link>) a la misma página con ?idioma=xx:
 * el proxy guarda la preferencia en una cookie y redirige a la URL de ese idioma.
 * - Por defecto: desplegable compacto para la cabecera.
 * - wide: botones a lo ancho (menú del móvil y perfil).
 */
export function LanguageSwitcher({ wide = false }: { wide?: boolean }) {
  const { lang, t } = useI18n();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const href = (l: string) => `${pathname}?${LOCALE_PARAM}=${l}`;

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent | KeyboardEvent) => {
      if (
        e instanceof KeyboardEvent
          ? e.key === "Escape"
          : !root.current?.contains(e.target as Node)
      )
        setOpen(false);
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", close);
    };
  }, [open]);

  if (wide) {
    return (
      <nav
        aria-label={t.nav.language}
        className="flex gap-1 rounded-xl border border-line bg-surface p-1"
      >
        {LOCALES.map((l) => (
          <a
            key={l}
            href={href(l)}
            hrefLang={l}
            lang={l}
            aria-current={l === lang ? "true" : undefined}
            className={`flex-1 rounded-lg py-2.5 text-center text-sm font-bold transition ${
              l === lang
                ? "bg-bg text-text ring-1 ring-line"
                : "text-muted hover:text-text"
            }`}
          >
            {LOCALE_NAMES[l]}
          </a>
        ))}
      </nav>
    );
  }

  return (
    <div ref={root} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-haspopup="true"
        aria-label={`${t.nav.language}: ${LOCALE_NAMES[lang]}`}
        className={`flex h-11 items-center gap-1.5 rounded-xl border px-3 text-sm font-bold uppercase text-muted transition hover:text-text ${
          open ? "border-var text-text" : "border-transparent hover:border-line"
        }`}
      >
        <GlobeIcon className="size-4" />
        {lang}
        <ChevronDownIcon
          className={`size-3.5 transition ${open ? "rotate-180" : ""}`}
        />
      </button>
      {open && (
        <ul className="absolute right-0 top-full z-40 mt-2 w-44 overflow-hidden rounded-xl border border-line bg-surface py-1 shadow-2xl shadow-black/50">
          {LOCALES.map((l) => (
            <li key={l}>
              <a
                href={href(l)}
                hrefLang={l}
                lang={l}
                aria-current={l === lang ? "true" : undefined}
                className={`flex items-center justify-between px-4 py-2.5 text-sm font-semibold transition hover:bg-bg ${l === lang ? "text-text" : "text-muted"}`}
              >
                {LOCALE_NAMES[l]}
                {l === lang && <CheckIcon className="size-4 text-var" />}
              </a>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
