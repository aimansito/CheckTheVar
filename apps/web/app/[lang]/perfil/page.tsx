import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { LanguageSwitcher } from "@/components/i18n/LanguageSwitcher";
import { ArrowRightIcon, TrophyIcon } from "@/components/icons";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { DifficultyForm } from "@/components/leagues/LeagueForms";
import { isCurrentUserAdmin } from "@/lib/admin";
import { getCurrentProfile, getModeStats, getTrophies } from "@/lib/auth";
import { signOut } from "@/lib/auth-actions";
import { dailyStreakToday } from "@/lib/dates";
import { MODES } from "@/lib/game/modes";
import { LOCALE_TAGS, fmt, getDictionary, langFromParams, localePath, type Dictionary, type Locale } from "@/lib/i18n";

export async function generateMetadata({ params }: PageProps<"/[lang]/perfil">): Promise<Metadata> {
  return { title: getDictionary(await langFromParams(params)).profile.metaTitle, robots: { index: false, follow: false } };
}

export default async function ProfilePage({ params, searchParams }: PageProps<"/[lang]/perfil">) {
  const lang = await langFromParams(params);
  const t = getDictionary(lang);
  return (
    <>
      <SiteHeader lang={lang} />
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-10">
        <Suspense fallback={<p className="text-muted">{t.profile.loading}</p>}>
          <Profile searchParams={searchParams} lang={lang} t={t} />
        </Suspense>
      </main>
      <SiteFooter lang={lang} />
    </>
  );
}

async function Profile({
  searchParams,
  lang,
  t,
}: {
  searchParams: PageProps<"/[lang]/perfil">["searchParams"];
  lang: Locale;
  t: Dictionary;
}) {
  const [profile, params] = await Promise.all([getCurrentProfile(), searchParams]);
  if (!profile) redirect(localePath(lang, "/entrar"));
  const [modeStats, trophies, isAdmin] = await Promise.all([getModeStats(), getTrophies(), isCurrentUserAdmin(profile.id)]);

  const tag = LOCALE_TAGS[lang];
  const days = (n: number) => `${n} ${n === 1 ? t.common.day : t.common.days}`;
  const { streak } = dailyStreakToday(profile.currentStreak, profile.lastDailyDate);
  const accuracy = profile.answersTotal ? Math.round((profile.answersCorrect / profile.answersTotal) * 100) : null;
  const stats = [
    { label: t.profile.points, value: profile.totalPoints.toLocaleString(tag) },
    { label: t.profile.streak, value: days(streak) },
    { label: t.profile.bestStreak, value: days(profile.bestStreak) },
    { label: t.profile.games, value: profile.gamesPlayed.toLocaleString(tag) },
    { label: t.profile.accuracy, value: accuracy === null ? "—" : `${accuracy} %` },
  ];

  return (
    <>
      {params.bienvenida && (
        <div className="mb-6 rounded-2xl bg-var p-5 text-bg">
          <p className="font-display text-3xl uppercase">{t.profile.welcomeTitle}</p>
          <p className="font-semibold">{t.profile.welcomeText}</p>
        </div>
      )}
      {params.contrasena && (
        <div className="mb-6 rounded-2xl border border-var bg-ok-bg p-4 text-sm font-semibold">{t.profile.passwordChanged}</div>
      )}
      {isAdmin && (
        <Link
          href="/admin"
          className="mb-6 flex items-center justify-between rounded-2xl border border-var/60 bg-ok-bg/50 px-5 py-4 font-semibold hover:border-var"
        >
          <span>
            <span className="mr-2 rounded bg-var px-1.5 py-0.5 text-xs font-bold uppercase text-bg">Admin</span>
            {t.profile.admin}
          </span>
          <span className="inline-flex items-center gap-1 text-var">
            {t.profile.enter}
            <ArrowRightIcon className="size-4" />
          </span>
        </Link>
      )}
      <p className="text-sm font-semibold uppercase tracking-wider text-var">{t.profile.kicker}</p>
      <h1 className="font-display text-5xl uppercase">@{profile.username}</h1>

      <div className="mt-6 grid gap-3 sm:grid-cols-3">
        {stats.map((s) => (
          <div key={s.label} className="rounded-2xl border border-line bg-surface p-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted">{s.label}</p>
            <p className="mt-1 font-display text-4xl text-var">{s.value}</p>
          </div>
        ))}
      </div>

      <h2 className="mt-10 font-display text-3xl uppercase">{t.profile.trophies}</h2>
      {trophies.length ? (
        <ul className="mt-4 grid gap-3 sm:grid-cols-2">
          {trophies.map((tr) => (
            <li key={tr.id} className="flex items-center gap-3 rounded-2xl border border-var/60 bg-ok-bg/50 p-4 font-semibold">
              <TrophyIcon className="size-5 text-var" />
              {tr.title}
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-3 rounded-xl border border-dashed border-line p-4 text-sm text-muted">
          {t.profile.trophiesEmptyA}{" "}
          <Link href={localePath(lang, "/ligas")} className="font-semibold text-text underline">
            {t.profile.trophiesEmptyLink}
          </Link>{" "}
          {t.profile.trophiesEmptyB}
        </p>
      )}

      <h2 className="mt-10 font-display text-3xl uppercase">{t.profile.records}</h2>
      <ul className="mt-4 divide-y divide-line/60 rounded-2xl border border-line bg-surface">
        {MODES.filter((m) => m.available).map((m) => {
          const s = modeStats[m.slug];
          return (
            <li key={m.slug} className="flex items-center justify-between gap-4 px-5 py-3.5">
              <div>
                <p className="font-bold">{t.modes[m.slug]?.name ?? m.name}</p>
                <p className="text-xs text-muted">
                  {s
                    ? fmt(t.profile.modeLine, { n: s.gamesPlayed, games: s.gamesPlayed === 1 ? t.common.game : t.common.games, s: s.bestStreak })
                    : t.profile.notPlayed}
                </p>
              </div>
              <div className="flex items-center gap-4">
                {s && <span className="font-display text-2xl text-var">{s.bestScore.toLocaleString(tag)}</span>}
                <Link href={localePath(lang, `/jugar/${m.path}`)} className="rounded-lg border border-line px-3 py-1.5 text-sm font-bold hover:border-var">
                  {t.common.play}
                </Link>
              </div>
            </li>
          );
        })}
      </ul>

      <h2 className="mt-10 font-display text-3xl uppercase">{t.profile.level}</h2>
      <p className="mt-1 text-sm text-muted">{t.profile.levelHint}</p>
      <div className="mt-4">
        <DifficultyForm current={profile.difficulty} />
      </div>

      <h2 className="mt-10 font-display text-3xl uppercase">{t.profile.language}</h2>
      <div className="mt-4 max-w-md">
        <Suspense fallback={null}>
          <LanguageSwitcher wide />
        </Suspense>
      </div>

      <div className="mt-10 flex flex-wrap gap-3">
        <Link href={localePath(lang, "/jugar/diario")} className="rounded-xl bg-var px-6 py-3.5 font-bold text-bg hover:brightness-110">
          {t.common.playDaily}
        </Link>
        <Link href={localePath(lang, "/perfil/seguridad")} className="rounded-xl border border-line bg-surface px-6 py-3.5 font-bold hover:border-var">
          {t.profile.changePassword}
        </Link>
        <form action={signOut}>
          <input type="hidden" name="lang" value={lang} />
          <button className="rounded-xl border border-line bg-surface px-6 py-3.5 font-bold hover:border-ko">{t.profile.signOut}</button>
        </form>
      </div>
    </>
  );
}
