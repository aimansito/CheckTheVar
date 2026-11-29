import type { MetadataRoute } from "next";
import { LOCALES, localePath } from "@/lib/i18n/config";
import { SITE_URL } from "@/lib/site";

/** Zonas privadas o sin contenido útil para buscadores (en todos los idiomas). */
const PRIVATE = ["/bienvenida", "/perfil", "/nueva-contrasena", "/recuperar", "/ligas/"];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/admin", "/api/", "/auth/", ...LOCALES.flatMap((l) => PRIVATE.map((p) => localePath(l, p)))],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
