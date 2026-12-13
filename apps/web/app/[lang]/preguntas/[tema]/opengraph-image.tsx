import { getDictionary, langFromParams } from "@/lib/i18n";
import { OG_SIZE, brandedOgImage } from "@/lib/og";

export const alt = "CHECK THE VAR";
export const size = OG_SIZE;
export const contentType = "image/png";

/** Imagen al compartir las preguntas de un tema. */
export default async function Image({ params }: { params: Promise<{ lang: string; tema: string }> }) {
  const t = getDictionary(await langFromParams(params));
  const text = t.seo.topics[(await params).tema];
  return brandedOgImage({
    kicker: t.footer.questions,
    title: text?.h1 ?? t.seo.topicsIndex.h1,
    subtitle: text?.intro ?? t.seo.topicsIndex.intro,
  });
}
