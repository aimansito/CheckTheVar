import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { getCurrentProfile } from "@/lib/auth";
import { MODES } from "@/lib/game/modes";
import { LOCALE_TAGS, fmt, getDictionary, langFromParams, localePath, type Dictionary, type Locale } from "@/lib/i18n";

export async function generateMetadata({ params }: PageProps<"/[lang]/bienvenida">): Promise<Metadata> {
  return { title: getDictionary(await langFromParams(params)).welcome.metaTitle, robots: { index: false, follow: false } };
}

/** Primera pantalla tras confirmar la cuenta: invita a jugar el reto diario. */
export default async function WelcomePage({ params }: PageProps<"/[lang]/bienvenida">) {
  const lang = await langFromParams(params);
  const t = getDictionary(lang);
  return (
    <>
      <SiteHeader lang={lang} />
      <main className="glow-top flex-1">
        <Suspense fallback={<p className="py-16 text-center text-muted">{t.welcome.preparing}</p>}>
          <Welcome lang={lang} t={t} />
        </Suspense>
      </main>
      <SiteFooter lang={lang} />
    </>
  );
}

async function Welcome({ lang, t }: { lang: Locale; t: Dictionary }) {
  const profile = await getCurrentProfile();
  if (!profile) redirect(localePath(lang, "/entrar"));
  const href = (p: string) => localePath(lang, p);

  // Con puntos ya en la cuenta, casi seguro jugó el reto de hoy como invitado y se le traspasaron.
  const playedAsGuest = profile.totalPoints > 0;
  const others = MODES.filter((m) => m.available && m.slug !== "daily").slice(0, 4);
  const level = fmt(t.levels.label, { name: t.levels[profile.difficulty].name });

  return (
    <div className="mx-auto max-w-2xl px-4 py-14 text-center sm:py-20">
      <p className="text-sm font-bold uppercase tracking-wider text-var">{t.welcome.kicker}</p>
      <h1 className="mt-2 font-display text-5xl uppercase leading-none sm:text-6xl">
        {t.welcome.hello} <span className="text-var">@{profile.username}</span>
      </h1>
      <p className="mx-auto mt-4 max-w-md text-muted">{fmt(t.welcome.active, { level })}</p>

      {playedAsGuest ? (
        <>
          <p className="mx-auto mt-6 max-w-md rounded-2xl border border-var bg-ok-bg px-5 py-4 font-semibold">
            {fmt(t.welcome.guestPoints, { n: profile.totalPoints.toLocaleString(LOCALE_TAGS[lang]) })}
          </p>
          <Link href={href("/jugar")} className="mt-8 inline-block rounded-xl bg-var px-8 py-4 text-lg font-bold text-bg hover:brightness-110">
            {t.welcome.chooseGame}
          </Link>
        </>
      ) : (
        <div className="mt-10 rounded-3xl border border-line bg-surface p-6 text-left sm:p-8">
          <p className="text-xs font-bold uppercase tracking-wider text-var">{t.welcome.firstPlay}</p>
          <p className="mt-1 font-display text-3xl uppercase">{t.welcome.playToday}</p>
          <p className="mt-2 text-sm text-muted">{t.welcome.playTodayText}</p>
          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <Link href={href("/jugar/diario")} className="rounded-xl bg-var px-6 py-3.5 text-center font-bold text-bg hover:brightness-110">
              {t.welcome.playDaily}
            </Link>
            <Link href={href("/jugar")} className="rounded-xl border border-line px-6 py-3.5 text-center font-bold hover:border-var">
              {t.welcome.allGames}
            </Link>
          </div>
        </div>
      )}

      <div className="mt-10 grid grid-cols-2 gap-3 text-left">
        {others.map((m) => {
          const text = t.modes[m.slug] ?? m;
          return (
            <Link key={m.slug} href={href(`/jugar/${m.path}`)} className="rounded-2xl border border-line bg-surface p-4 transition hover:border-var">
              <p className="font-display text-xl uppercase">{text.name}</p>
              <p className="mt-1 text-xs text-muted">{text.tagline}</p>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
