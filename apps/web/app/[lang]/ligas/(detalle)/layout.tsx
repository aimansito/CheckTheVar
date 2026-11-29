import { Suspense } from "react";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { getDictionary, langFromParams } from "@/lib/i18n";

/**
 * Cabecera y pie de una liga (y de su jornada). El layout solo lee el idioma, que se conoce al
 * compilar; el id de la liga lo lee la página dentro del Suspense.
 */
export default async function LeagueLayout({ children, params }: LayoutProps<"/[lang]/ligas">) {
  const lang = await langFromParams(params);
  return (
    <>
      <SiteHeader lang={lang} />
      <main className="flex flex-1 flex-col">
        <Suspense fallback={<p className="py-16 text-center text-muted">{getDictionary(lang).leagues.loadingStandings}</p>}>{children}</Suspense>
      </main>
      <SiteFooter lang={lang} />
    </>
  );
}
