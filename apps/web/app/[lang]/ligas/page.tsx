import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import Link from "next/link";
import { Suspense } from "react";
import { Corners } from "@/components/brand/Logo";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { CreateLeagueForm, JoinLeagueForm } from "@/components/leagues/LeagueForms";
import { getCurrentProfile } from "@/lib/auth";
import { formatWhen } from "@/lib/format";
import { LOCALE_TAGS, fmt, getDictionary, langFromParams, localePath, type Dictionary, type Locale } from "@/lib/i18n";
import { listLeagues, type LeagueSummary } from "@/lib/leagues";

export async function generateMetadata({ params }: PageProps<"/[lang]/ligas">): Promise<Metadata> {
  const lang = await langFromParams(params);
  const t = getDictionary(lang).seo.leagues;
  return pageMetadata(lang, "/ligas", t.title, t.description);
}

export default async function LeaguesPage({ params }: PageProps<"/[lang]/ligas">) {
  const lang = await langFromParams(params);
  const t = getDictionary(lang);
  return (
    <>
      <SiteHeader lang={lang} />
      <main className="flex-1">
        <Suspense fallback={<p className="py-16 text-center text-muted">{t.leagues.opening}</p>}>
          <Leagues lang={lang} t={t} />
        </Suspense>
      </main>
      <SiteFooter lang={lang} />
    </>
  );
}

async function Leagues({ lang, t }: { lang: Locale; t: Dictionary }) {
  const profile = await getCurrentProfile();
  if (!profile) return <LeaguesIntro lang={lang} t={t} />;
  const leagues = await listLeagues(profile.id);

  return (
    <div className="mx-auto grid w-full max-w-6xl grid-cols-[minmax(0,1fr)] gap-8 px-4 py-10 lg:grid-cols-[minmax(0,1fr)_400px]">
      <section className="min-w-0">
        <p className="text-sm font-bold uppercase tracking-wider text-var">{t.leagues.kicker}</p>
        <h1 className="font-display text-5xl uppercase">{t.leagues.mine}</h1>
        {leagues.length ? (
          <ul className="mt-6 space-y-3">
            {leagues.map((l) => (
              <LeagueRow key={l.id} l={l} lang={lang} t={t} />
            ))}
          </ul>
        ) : (
          <p className="mt-6 rounded-xl border border-dashed border-line p-5 text-muted">{t.leagues.none}</p>
        )}
      </section>

      <aside className="min-w-0 space-y-6">
        <div className="rounded-2xl border border-line bg-surface p-5 sm:p-6">
          <h2 className="font-display text-3xl uppercase">{t.leagues.joinTitle}</h2>
          <div className="mt-4">
            <JoinLeagueForm />
          </div>
        </div>
        <div className="rounded-2xl border border-line bg-surface p-5 sm:p-6">
          <h2 className="font-display text-3xl uppercase">{t.leagues.createTitle}</h2>
          <p className="mt-1 text-sm text-muted">{t.leagues.createHint}</p>
          <div className="mt-4">
            <CreateLeagueForm defaultDifficulty={profile.difficulty} />
          </div>
        </div>
      </aside>
    </div>
  );
}

function LeagueRow({ l, lang, t }: { l: LeagueSummary; lang: Locale; t: Dictionary }) {
  const level = l.difficulty && l.difficulty in t.levels ? fmt(t.levels.label, { name: t.levels[l.difficulty as "normal"].name }) : "";
  return (
    <li>
      <Link href={localePath(lang, `/ligas/${l.id}`)} className="flex items-center gap-4 rounded-2xl border border-line bg-surface p-5 transition hover:border-var">
        <span className="flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-xl bg-bezel font-display text-var">
          <span className="text-2xl leading-none">{l.position ?? "–"}</span>
          <span className="text-[9px] text-muted">{t.leagues.position}</span>
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate font-display text-2xl uppercase">{l.name}</span>
          <span className="block text-sm text-muted">
            {l.format === "head_to_head" ? t.leagues.h2h : t.leagues.byPoints} · {l.members} {l.members === 1 ? t.common.player : t.common.players} ·{" "}
            {level}
          </span>
          {l.matchday && (
            <span className="block text-xs text-muted">
              {fmt(t.leagues.matchdayLine, { n: l.matchday, theme: l.theme ?? t.common.mixed, when: formatWhen(l.closesAt, LOCALE_TAGS[lang]) })}
            </span>
          )}
        </span>
        {l.matchday && (
          <span className={`shrink-0 rounded-md px-2 py-0.5 text-[11px] font-extrabold uppercase ${l.played ? "border border-line text-muted" : "bg-var text-bg"}`}>
            {l.played ? t.leagues.played : t.leagues.toPlay}
          </span>
        )}
      </Link>
    </li>
  );
}

/** Sin sesión: qué es una liga. */
function LeaguesIntro({ lang, t }: { lang: Locale; t: Dictionary }) {
  return (
    <section className="glow-top">
      <div className="mx-auto max-w-4xl px-4 py-16 text-center">
        <div className="scanlines relative overflow-hidden rounded-3xl border border-line bg-screen px-6 py-14">
          <Corners />
          <h1 className="relative font-display text-5xl uppercase leading-none sm:text-6xl">
            {t.leagues.introA} <span className="text-var">{t.leagues.introB}</span>
          </h1>
          <p className="relative mx-auto mt-4 max-w-xl text-muted">{t.leagues.introText}</p>
          <div className="relative mt-8 flex flex-wrap justify-center gap-3">
            <Link href={localePath(lang, "/registro?next=/ligas")} className="rounded-xl bg-var px-6 py-3.5 font-bold text-bg hover:brightness-110">
              {t.common.createAccountFree}
            </Link>
            <Link href={localePath(lang, "/entrar?next=/ligas")} className="rounded-xl border border-line bg-surface px-6 py-3.5 font-bold hover:border-var">
              {t.common.haveAccount}
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
