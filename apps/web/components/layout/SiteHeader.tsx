import Link from "next/link";
import { Suspense } from "react";
import { Logo } from "@/components/brand/Logo";
import { LanguageSwitcher } from "@/components/i18n/LanguageSwitcher";
import { MobileMenu } from "@/components/layout/MobileMenu";
import { getCurrentProfile, type Profile } from "@/lib/auth";
import { dailyStreakToday } from "@/lib/dates";
import { LOCALE_TAGS, fmt, getDictionary, localePath, type Dictionary, type Locale } from "@/lib/i18n";

export function SiteHeader({ lang }: { lang: Locale }) {
  const t = getDictionary(lang);
  const href = (p: string) => localePath(lang, p);
  const nav = [
    { href: href("/jugar"), label: t.nav.games },
    { href: href("/ranking"), label: t.nav.ranking },
    { href: href("/ligas"), label: t.nav.leagues },
    { href: `${href("/")}#como-funciona`, label: t.nav.how },
  ];
  return (
    <header className="sticky top-0 z-30 border-b border-line/60 bg-bg/85 backdrop-blur">
      <div className="relative mx-auto flex h-20 max-w-6xl items-center justify-between gap-4 px-4 sm:h-24 sm:px-6">
        <Logo size="header" href={href("/")} />
        <nav className="hidden items-center gap-8 text-base font-medium text-muted lg:flex">
          {nav.map((item) => (
            <Link key={item.href} href={item.href} className="transition hover:text-text">
              {item.label}
            </Link>
          ))}
        </nav>
        {/* Ordenador */}
        <div className="hidden items-center gap-3 lg:flex">
          <Suspense fallback={null}>
            <LanguageSwitcher />
          </Suspense>
          <Suspense fallback={<div className="h-12 w-44" aria-hidden />}>
            <AccountSlot lang={lang} t={t} />
          </Suspense>
        </div>
        {/* Móvil y tablet */}
        <MobileMenu
          nav={nav}
          account={
            <Suspense fallback={<div className="h-28" aria-hidden />}>
              <MobileAccount lang={lang} t={t} />
            </Suspense>
          }
        />
      </div>
    </header>
  );
}

async function AccountSlot({ lang, t }: { lang: Locale; t: Dictionary }) {
  const profile = await getCurrentProfile();
  if (profile) {
    return (
      <div className="flex items-center gap-2">
        <StreakChip profile={profile} lang={lang} t={t} />
        <Link
          href={localePath(lang, "/perfil")}
          className="flex items-center gap-3 rounded-xl border border-line bg-surface px-4 py-2.5 text-base font-semibold"
        >
          <span className="text-var">
            {profile.totalPoints.toLocaleString(LOCALE_TAGS[lang])} {t.common.pts}
          </span>
          <span className="hidden text-muted xl:inline">@{profile.username}</span>
        </Link>
      </div>
    );
  }
  return (
    <div className="flex items-center gap-3 text-base font-semibold">
      <Link href={localePath(lang, "/entrar")} className="rounded-lg px-3 py-2 text-muted hover:text-text">
        {t.nav.signIn}
      </Link>
      <Link href={localePath(lang, "/registro")} className="rounded-xl bg-var px-5 py-3 text-bg hover:brightness-110">
        {t.nav.signUp}
      </Link>
    </div>
  );
}

/** Bloque de sesión dentro del menú hamburguesa. */
async function MobileAccount({ lang, t }: { lang: Locale; t: Dictionary }) {
  const profile = await getCurrentProfile();
  if (profile) {
    return (
      <div className="grid gap-2">
        <StreakChip profile={profile} lang={lang} t={t} wide />
        <Link
          href={localePath(lang, "/perfil")}
          className="flex items-center justify-between rounded-xl border border-line bg-surface px-4 py-3.5 font-semibold"
        >
          <span>
            {t.nav.myProfile} <span className="text-muted">@{profile.username}</span>
          </span>
          <span className="text-var">
            {profile.totalPoints.toLocaleString(LOCALE_TAGS[lang])} {t.common.pts}
          </span>
        </Link>
      </div>
    );
  }
  return (
    <div className="grid gap-2 font-semibold">
      <Link href={localePath(lang, "/registro")} className="rounded-xl bg-var px-4 py-3.5 text-center text-bg">
        {t.nav.signUp}
      </Link>
      <Link href={localePath(lang, "/entrar")} className="rounded-xl border border-line bg-surface px-4 py-3.5 text-center">
        {t.nav.signIn}
      </Link>
    </div>
  );
}

/**
 * Racha del reto diario. Si aún no has jugado hoy, avisa (en ámbar) y lleva al reto:
 * es el recordatorio para no perderla.
 */
function StreakChip({ profile, lang, t, wide = false }: { profile: Profile; lang: Locale; t: Dictionary; wide?: boolean }) {
  const { streak, playedToday } = dailyStreakToday(profile.currentStreak, profile.lastDailyDate);
  const label = streak === 1 ? t.streak.dayOne : t.streak.dayOther;
  if (playedToday) {
    return (
      <span
        className={`flex items-center justify-center gap-1.5 rounded-xl border border-var/50 bg-ok-bg px-3 py-2.5 font-display text-lg leading-none text-var ${wide ? "w-full" : ""}`}
        title={t.streak.playedTitle}
      >
        <span aria-hidden>🔥</span>
        {streak}{" "}
        {wide ? (
          <span className="font-sans text-sm font-semibold">
            {label} · {t.streak.doneToday}
          </span>
        ) : (
          <span className="sr-only">{label}</span>
        )}
      </span>
    );
  }
  return (
    <Link
      href={localePath(lang, "/jugar/diario")}
      className={`flex items-center justify-center gap-1.5 rounded-xl border border-[#f5c542]/60 bg-[#f5c542]/10 px-3 py-2.5 text-sm font-bold text-[#f5c542] transition hover:border-[#f5c542] ${wide ? "w-full" : ""}`}
      title={streak > 0 ? fmt(t.streak.keepTitle, { n: streak }) : t.streak.startTitle}
    >
      <span aria-hidden>🔥</span>
      <span className="font-display text-lg leading-none">{streak}</span>
      <span className={wide ? "" : "hidden xl:inline"}>{streak > 0 ? t.streak.playToday : t.streak.start}</span>
    </Link>
  );
}
