import type { Metadata } from "next";
import { LOCALES, LOCALE_TAGS, getDictionary, localePath, type Locale } from "@/lib/i18n";
import { SITE_URL } from "@/lib/site";

/**
 * Metadatos de una página pública: título, descripción, URL canónica, versiones en otros idiomas
 * (hreflang) y vista previa al compartir.
 *
 * Importante: la canónica se escribe SIEMPRE con la ruta pública. El español se sirve por dentro
 * desde /es/..., y una canónica relativa ("./") acabaría apuntando a /es/..., que redirige.
 */
export function pageMetadata(lang: Locale, path: string, title: string, description: string, opts: { absoluteTitle?: boolean } = {}): Metadata {
  const url = `${SITE_URL}${localePath(lang, path)}`;
  const t = getDictionary(lang).meta;
  return {
    title: opts.absoluteTitle ? { absolute: title } : title,
    description,
    alternates: {
      canonical: url,
      languages: {
        ...Object.fromEntries(LOCALES.map((l) => [LOCALE_TAGS[l], `${SITE_URL}${localePath(l, path)}`])),
        "x-default": `${SITE_URL}${localePath("es", path)}`,
      },
    },
    openGraph: {
      type: "website",
      siteName: "CHECK THE VAR",
      locale: t.ogLocale,
      url,
      title: opts.absoluteTitle ? title : `${title} · CHECK THE VAR`,
      description,
    },
    twitter: { card: "summary_large_image", title: opts.absoluteTitle ? title : `${title} · CHECK THE VAR`, description },
  };
}
