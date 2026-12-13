import { getDictionary, langFromParams } from "@/lib/i18n";
import { modeByPath } from "@/lib/game/modes";
import { OG_SIZE, brandedOgImage } from "@/lib/og";

export const alt = "CHECK THE VAR";
export const size = OG_SIZE;
export const contentType = "image/png";

/** Imagen al compartir un juego: su nombre y para qué sirve, en el idioma de la página. */
export default async function Image({ params }: { params: Promise<{ lang: string; modo: string }> }) {
  const t = getDictionary(await langFromParams(params));
  const info = modeByPath((await params).modo);
  const mode = info ? t.modes[info.slug] : undefined;
  return brandedOgImage({
    kicker: t.nav.games,
    title: mode?.name ?? "CHECK THE VAR",
    subtitle: mode?.tagline ?? t.meta.description,
  });
}
