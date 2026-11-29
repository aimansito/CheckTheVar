import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { Game } from "@/components/game/Game";
import { getDictionary, langFromParams, localePath, type Locale } from "@/lib/i18n";
import { currentUserId, viewLeague } from "@/lib/leagues";

export async function generateMetadata({ params }: PageProps<"/[lang]/ligas/[id]/jornada">): Promise<Metadata> {
  return { title: getDictionary(await langFromParams(params)).leagues.matchdayTitle, robots: { index: false, follow: false } };
}

/** Cabecera y Suspense: en el layout de la liga. */
export default async function MatchdayPage({ params }: PageProps<"/[lang]/ligas/[id]/jornada">) {
  const lang = await langFromParams(params);
  return <Matchday params={params} lang={lang} />;
}

async function Matchday({ params, lang }: { params: PageProps<"/[lang]/ligas/[id]/jornada">["params"]; lang: Locale }) {
  const leagueId = Number((await params).id);
  if (!Number.isInteger(leagueId) || leagueId <= 0) notFound();
  const userId = await currentUserId();
  if (!userId) redirect(localePath(lang, `/entrar?next=/ligas/${leagueId}`));
  const l = await viewLeague(userId, leagueId);
  if (!l) notFound();
  // Sin jornada abierta (o ya jugada): de vuelta a la liga.
  if (!l.current || l.current.myStatus === "played") redirect(localePath(lang, `/ligas/${leagueId}`));
  return <Game mode="league" matchdayId={l.current.id} leagueId={leagueId} />;
}
