import { LOCALE_TAGS, localePath, type Dictionary, type Locale } from "@/lib/i18n";
import { SITE_NAME, SITE_URL } from "@/lib/site";

/**
 * Datos estructurados (schema.org) para que Google entienda qué es cada página.
 * Se escapan los "<" para que ningún texto pueda cerrar la etiqueta <script>.
 */
export function JsonLd({ data }: { data: Record<string, unknown> | Record<string, unknown>[] }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />;
}

const abs = (lang: Locale, path: string) => `${SITE_URL}${localePath(lang, path)}`;

/** Web y organización: en todas las páginas públicas. */
export function siteSchema(lang: Locale, t: Dictionary) {
  return [
    {
      "@context": "https://schema.org",
      "@type": "WebSite",
      name: SITE_NAME,
      url: abs(lang, "/"),
      inLanguage: LOCALE_TAGS[lang],
      description: t.seo.home.description,
    },
    {
      "@context": "https://schema.org",
      "@type": "Organization",
      name: SITE_NAME,
      url: SITE_URL,
      logo: `${SITE_URL}/logo-principal.png`,
    },
  ];
}

/** Preguntas frecuentes visibles en la página (no se marca nada que no se vea). */
export function faqSchema(faq: { q: string; a: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
  };
}

/** Migas: Inicio > Juegos > Modo. */
export function breadcrumbSchema(items: { name: string; path: string }[], lang: Locale) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((it, i) => ({ "@type": "ListItem", position: i + 1, name: it.name, item: abs(lang, it.path) })),
  };
}

/** Un juego del sitio: aplicación web gratuita de la categoría juegos. */
export function gameSchema(lang: Locale, path: string, name: string, description: string) {
  return {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: `${name} · ${SITE_NAME}`,
    url: abs(lang, path),
    description,
    applicationCategory: "GameApplication",
    operatingSystem: "Any",
    inLanguage: LOCALE_TAGS[lang],
    isAccessibleForFree: true,
    offers: { "@type": "Offer", price: "0", priceCurrency: "EUR" },
  };
}
