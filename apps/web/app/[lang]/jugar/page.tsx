import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import { Suspense } from "react";
import { GameTiles } from "@/components/game/GameTiles";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { getCurrentProfile, getModeStats } from "@/lib/auth";
import { getDictionary, langFromParams, type Locale } from "@/lib/i18n";

export async function generateMetadata({ params }: PageProps<"/[lang]/jugar">): Promise<Metadata> {
  const lang = await langFromParams(params);
  const t = getDictionary(lang).seo.play;
  return pageMetadata(lang, "/jugar", t.title, t.description);
}

export default async function PlayPage({ params }: PageProps<"/[lang]/jugar">) {
  const lang = await langFromParams(params);
  const t = getDictionary(lang).play;
  return (
    <>
      <SiteHeader lang={lang} />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10">
        <p className="text-sm font-bold uppercase tracking-wider text-var">{t.kicker}</p>
        <h1 className="font-display text-5xl uppercase">{t.title}</h1>
        <p className="mb-8 mt-3 max-w-3xl text-muted">{getDictionary(lang).seo.play.intro}</p>
        <Suspense fallback={<GameTiles lang={lang} bests={null} loggedIn={false} />}>
          <ModeGridWithStats lang={lang} />
        </Suspense>
      </main>
      <SiteFooter lang={lang} />
    </>
  );
}

async function ModeGridWithStats({ lang }: { lang: Locale }) {
  const profile = await getCurrentProfile();
  const bests = profile ? await getModeStats() : null;
  return <GameTiles lang={lang} bests={bests} loggedIn={Boolean(profile)} />;
}
