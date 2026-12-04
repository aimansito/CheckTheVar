import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Corners } from "@/components/brand/Logo";
import { GameTiles } from "@/components/game/GameTiles";
import {
  ChevronDownIcon,
  ChevronUpIcon,
  FlameIcon,
  MinusIcon,
} from "@/components/icons";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { JsonLd, faqSchema, siteSchema } from "@/components/seo/JsonLd";
import { getCurrentProfile, getModeStats } from "@/lib/auth";
import { pageMetadata } from "@/lib/seo";
import { TOPICS } from "@/lib/topics";
import { dailyStreakToday } from "@/lib/dates";
import {
  LOCALE_TAGS,
  fmt,
  getDictionary,
  langFromParams,
  localePath,
  type Dictionary,
  type Locale,
} from "@/lib/i18n";

const STANDINGS = [
  { pos: 1, n: 1, pts: 2840, form: "up" },
  { pos: 2, n: 0, pts: 2715, form: "up", me: true },
  { pos: 3, n: 3, pts: 2590, form: "down" },
  { pos: 4, n: 4, pts: 2410, form: "same" },
  { pos: 5, n: 5, pts: 2205, form: "down" },
];

export async function generateMetadata({ params }: PageProps<"/[lang]">): Promise<Metadata> {
  const lang = await langFromParams(params);
  const t = getDictionary(lang).seo.home;
  return pageMetadata(lang, "/", `CHECK THE VAR · ${t.title}`, t.description, { absoluteTitle: true });
}

export default async function HomePage({ params }: PageProps<"/[lang]">) {
  const lang = await langFromParams(params);
  const t = getDictionary(lang);
  return (
    <>
      <SiteHeader lang={lang} />
      <main className="flex-1">
        <Games lang={lang} t={t} />
        <Leagues lang={lang} t={t} />
        <HowItWorks t={t} />
        <Topics lang={lang} t={t} />
        <Faq t={t} />
        <FinalCta lang={lang} t={t} />
      </main>
      <SiteFooter lang={lang} />
      <JsonLd data={[...siteSchema(lang, t), faqSchema(t.seo.home.faq)]} />
    </>
  );
}

/** Enlaces a las preguntas por tema (contenido para buscadores y enlaces internos). */
function Topics({ lang, t }: { lang: Locale; t: Dictionary }) {
  return (
    <section id="preguntas" className="scroll-mt-24 border-t border-line/60 sm:scroll-mt-28">
      <div className="mx-auto max-w-6xl px-4 py-16">
        <h2 className="font-display text-4xl uppercase">{t.seo.topicsIndex.h1}</h2>
        <p className="mt-2 max-w-3xl text-muted">{t.seo.topicsIndex.intro}</p>
        <ul className="mt-6 flex flex-wrap gap-2">
          {TOPICS.map((topic) => (
            <li key={topic.slug}>
              <Link
                href={localePath(lang, `/preguntas/${topic.slug}`)}
                className="inline-block rounded-xl border border-line bg-surface px-4 py-2.5 text-sm font-semibold transition hover:border-var"
              >
                {t.seo.topics[topic.slug]?.h1}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/** Preguntas frecuentes: responden a lo que la gente busca ("¿es gratis?", "¿de qué son las preguntas?"). */
function Faq({ t }: { t: Dictionary }) {
  return (
    <section id="preguntas-frecuentes" className="scroll-mt-24 border-t border-line/60 sm:scroll-mt-28">
      <div className="mx-auto max-w-3xl px-4 py-16">
        <h2 className="font-display text-4xl uppercase">{t.seo.home.faqTitle}</h2>
        <div className="mt-8 divide-y divide-line/60 rounded-2xl border border-line bg-surface">
          {t.seo.home.faq.map((f) => (
            <details key={f.q} className="group px-5 py-4">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold [&::-webkit-details-marker]:hidden">
                {f.q}
                <ChevronDownIcon className="size-5 text-muted transition group-open:rotate-180" />
              </summary>
              <p className="mt-3 text-muted">{f.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

function Games({ lang, t }: { lang: Locale; t: Dictionary }) {
  return (
    <section id="juegos" className="glow-top scroll-mt-24 sm:scroll-mt-28">
      <div className="mx-auto max-w-6xl px-4 pb-16 pt-8 sm:pt-12">
        <div className="mb-6 text-center sm:mb-8">
          <h1 className="font-display text-4xl uppercase leading-none sm:text-6xl">
            {t.home.h1a} <span className="text-var">{t.home.h1b}</span>
          </h1>
          <p className="mt-3 text-muted">{t.home.sub}</p>
        </div>
        <Suspense
          fallback={<GameTiles lang={lang} bests={null} loggedIn={false} />}
        >
          <GamesWithStats lang={lang} t={t} />
        </Suspense>
      </div>
    </section>
  );
}

async function GamesWithStats({ lang, t }: { lang: Locale; t: Dictionary }) {
  const profile = await getCurrentProfile();
  const bests = profile ? await getModeStats() : null;
  const daily = profile
    ? dailyStreakToday(profile.currentStreak, profile.lastDailyDate)
    : null;
  return (
    <>
      {daily && !daily.playedToday && (
        <Link
          href={localePath(lang, "/jugar/diario")}
          className="mb-5 flex items-center justify-between gap-4 rounded-2xl border border-[#f5c542]/60 bg-[#f5c542]/10 px-5 py-4 transition hover:border-[#f5c542]"
        >
          <span>
            <span className="flex items-center gap-2 font-display text-2xl uppercase leading-tight">
              <FlameIcon className="size-6 text-[#f5c542]" />
              {daily.streak > 0
                ? fmt(t.home.atStake, {
                    n: daily.streak,
                    days: daily.streak === 1 ? t.common.day : t.common.days,
                  })
                : t.home.startToday}
            </span>
            <span className="text-sm text-muted">{t.home.reminder}</span>
          </span>
          <span className="shrink-0 rounded-xl bg-[#f5c542] px-4 py-2.5 font-bold text-bg">
            {t.common.play}
          </span>
        </Link>
      )}
      <GameTiles lang={lang} bests={bests} loggedIn={Boolean(profile)} />
    </>
  );
}

function Leagues({ lang, t }: { lang: Locale; t: Dictionary }) {
  return (
    <section id="ligas" className="scroll-mt-24 sm:scroll-mt-28">
      <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-20 md:grid-cols-2">
        <div>
          <h2 className="font-display text-4xl uppercase leading-none sm:text-5xl">
            {t.home.leaguesTitle}
          </h2>
          <p className="mt-4 text-muted">{t.home.leaguesText}</p>
          <div className="mt-6 flex flex-wrap gap-2">
            {t.home.themes.map((theme) => (
              <span
                key={theme}
                className="rounded-md border border-line bg-surface px-2.5 py-1 text-xs font-semibold text-muted"
              >
                {theme}
              </span>
            ))}
          </div>
          <Link
            href={localePath(lang, "/ligas")}
            className="mt-8 inline-block rounded-xl bg-var px-6 py-3.5 font-bold text-bg hover:brightness-110"
          >
            {t.home.createMyLeague}
          </Link>
        </div>
        <div className="rounded-2xl border border-line bg-surface p-5">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-xl uppercase">
              {t.home.standings} ·{" "}
              <span className="text-var">{fmt(t.home.matchday, { n: 7 })}</span>
            </h3>
            <span className="text-xs text-muted">{t.home.example}</span>
          </div>
          <table className="mt-4 w-full text-sm">
            <thead className="text-left text-xs uppercase text-muted">
              <tr>
                <th className="pb-2 font-semibold">#</th>
                <th className="pb-2 font-semibold">{t.home.colPlayer}</th>
                <th className="pb-2 text-right font-semibold">
                  {t.leagues.colPts}
                </th>
                <th className="pb-2 text-right font-semibold">
                  {t.home.colForm}
                </th>
              </tr>
            </thead>
            <tbody>
              {STANDINGS.map((r) => (
                <tr
                  key={r.pos}
                  className={`border-t border-line/60 ${r.me ? "text-var" : ""}`}
                >
                  <td className="py-2.5 font-bold">{r.pos}</td>
                  <td className="py-2.5 font-semibold">
                    {r.me ? t.common.you : fmt(t.home.samplePlayer, { n: r.n })}
                  </td>
                  <td className="py-2.5 text-right tabular-nums">
                    {r.pts.toLocaleString(LOCALE_TAGS[lang])}
                  </td>
                  <td
                    className={`py-2.5 ${r.form === "down" ? "text-ko" : r.form === "up" ? "text-var" : "text-muted"}`}
                  >
                    <span className="flex justify-end">
                      {r.form === "up" ? (
                        <ChevronUpIcon />
                      ) : r.form === "down" ? (
                        <ChevronDownIcon />
                      ) : (
                        <MinusIcon />
                      )}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}

function HowItWorks({ t }: { t: Dictionary }) {
  return (
    <section
      id="como-funciona"
      className="scroll-mt-24 sm:scroll-mt-28 border-t border-line/60"
    >
      <div className="mx-auto max-w-6xl px-4 py-16">
        <h2 className="font-display text-4xl uppercase">{t.home.howTitle}</h2>
        <div className="mt-8 grid gap-4 md:grid-cols-3">
          {t.home.steps.map((s, i) => (
            <div
              key={s.title}
              className="relative overflow-hidden rounded-2xl border border-line bg-surface p-6"
            >
              <span className="font-display text-4xl text-var">
                {String(i + 1).padStart(2, "0")}
              </span>
              <h3 className="mt-2 text-lg font-bold">{s.title}</h3>
              <p className="mt-1 text-sm text-muted">{s.text}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function FinalCta({ lang, t }: { lang: Locale; t: Dictionary }) {
  return (
    <section className="px-4 py-20">
      <div className="scanlines relative mx-auto max-w-4xl overflow-hidden rounded-3xl border border-line bg-screen px-6 py-14 text-center">
        <Corners />
        <h2 className="relative font-display text-4xl uppercase sm:text-5xl">
          {t.home.finalA} <span className="text-var">{t.home.finalB}</span>
        </h2>
        <p className="relative mx-auto mt-4 max-w-xl text-muted">
          {t.home.finalText}
        </p>
        <div className="relative mt-8 flex flex-wrap justify-center gap-3">
          <Link
            href={localePath(lang, "/registro")}
            className="rounded-xl bg-var px-6 py-3.5 font-bold text-bg hover:brightness-110"
          >
            {t.common.createAccountFree}
          </Link>
          <Link
            href={localePath(lang, "/jugar/diario")}
            className="rounded-xl border border-line bg-surface px-6 py-3.5 font-bold hover:border-var"
          >
            {t.home.playNoAccount}
          </Link>
        </div>
      </div>
    </section>
  );
}
