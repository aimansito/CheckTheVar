import type { MetadataRoute } from "next";
import { MODES } from "@/lib/game/modes";
import { LOCALES, LOCALE_TAGS, localePath } from "@/lib/i18n/config";
import { LEGAL_DOCS } from "@/lib/legal";
import { SITE_URL } from "@/lib/site";
import { TOPICS } from "@/lib/topics";

/**
 * Páginas públicas que queremos en Google, en cada idioma y enlazadas entre sí (hreflang).
 * Las privadas están bloqueadas en robots.ts.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  const pages: [string, number, "daily" | "weekly" | "monthly" | "yearly"][] = [
    ["/", 1, "daily"],
    ["/jugar", 0.9, "daily"],
    ...MODES.filter((m) => m.available).map((m): [string, number, "daily"] => [`/jugar/${m.path}`, m.slug === "daily" ? 0.9 : 0.8, "daily"]),
    ["/preguntas", 0.8, "weekly"],
    ...TOPICS.map((t): [string, number, "weekly"] => [`/preguntas/${t.slug}`, 0.8, "weekly"]),
    ["/ranking", 0.7, "daily"],
    ["/ligas", 0.7, "weekly"],
    ["/registro", 0.5, "monthly"],
    ["/entrar", 0.3, "monthly"],
  ];
  // Los textos legales solo existen en español: solo esa versión va al sitemap.
  const legal = Object.keys(LEGAL_DOCS).map((slug) => ({
    url: `${SITE_URL}/legal/${slug}`,
    changeFrequency: "yearly" as const,
    priority: 0.1,
  }));

  // Fecha de última actualización: las páginas diarias cambian cada día; el resto, con cada versión.
  const today = new Date(new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Madrid" }).format(new Date()));
  return [...pages.flatMap(([path, priority, changeFrequency]) => {
    const languages = Object.fromEntries(LOCALES.map((l) => [LOCALE_TAGS[l], `${SITE_URL}${localePath(l, path)}`]));
    return LOCALES.map((lang) => ({
      url: `${SITE_URL}${localePath(lang, path)}`,
      lastModified: today,
      changeFrequency,
      // El español es el idioma principal: las otras versiones, un poco por debajo.
      priority: lang === "es" ? priority : Math.round(priority * 0.9 * 10) / 10,
      alternates: { languages },
    }));
  }), ...legal];
}
