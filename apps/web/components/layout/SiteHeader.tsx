import Link from "next/link";
import { Suspense } from "react";
import { Logo } from "@/components/brand/Logo";
import { LanguageSwitcher } from "@/components/i18n/LanguageSwitcher";
import { FlameIcon } from "@/components/icons";
import { MobileMenu } from "@/components/layout/MobileMenu";
import { getCurrentProfile, type Profile } from "@/lib/auth";
import { dailyStreakToday } from "@/lib/dates";
import {
  LOCALE_TAGS,
  fmt,
  getDictionary,
  localePath,
  type Dictionary,
  type Locale,
} from "@/lib/i18n";

/**
 * Cabecera en tres zonas: marca a la izquierda, secciones en el centro y, a la derecha,
 * la racha, la cuenta y el idioma (el idioma, siempre al final).
 */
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
      <div className="relative mx-auto flex h-20 max-w-7xl items-center gap-6 px-4 sm:h-24 sm:px-6 lg:px-8">
        <Logo size="header" href={href("/")} />

        {/* Ordenador */}
        <nav className="hidden flex-1 items-center justify-center gap-10 whitespace-nowrap text-[15px] font-medium text-muted xl:flex">
          {nav.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="transition hover:text-text"
            >
              {item.label}
            </Link>
          ))}
        </nav>
        <div className="hidden items-center gap-3 xl:flex">
          <Suspense fallback={<div className="h-11 w-48" aria-hidden />}>
            <AccountSlot lang={lang} t={t} />
          </Suspense>
          <span className="mx-1 h-6 w-px bg-line" aria-hidden />
          <Suspense fallback={<div className="h-11 w-20" aria-hidden />}>
            <LanguageSwitcher />
          </Suspense>
        </div>

        {/* Móvil y tablet */}
        <div className="ml-auto xl:hidden">
          <MobileMenu
            nav={nav}
            account={
              <Suspense fallback={<div className="h-28" aria-hidden />}>
                <MobileAccount lang={lang} t={t} />
              </Suspense>
            }
          />
        </div>
      </div>
    </header>
  );
}

async function AccountSlot({ lang, t }: { lang: Locale; t: Dictionary }) {
  const profile = await getCurrentProfile();
  if (profile) {
    return (
      <div className="flex items-center gap-3">
        <StreakChip profile={profile} lang={lang} t={t} />
        <Link
          href={localePath(lang, "/perfil")}
          className="flex h-11 items-center gap-3 rounded-xl border border-line bg-surface px-4 text-sm font-semibold transition hover:border-muted"
        >
          <span className="font-display text-lg leading-none text-var">
            {profile.totalPoints.toLocaleString(LOCALE_TAGS[lang])}
          </span>
          <span className="text-muted">@{profile.username}</span>
        </Link>
      </div>
    );
  }
  return (
    <div className="flex items-center gap-2 text-sm font-semibold">
      <Link
        href={localePath(lang, "/entrar")}
        className="flex h-11 items-center rounded-xl px-4 text-muted transition hover:text-text"
      >
        {t.nav.signIn}
      </Link>
      <Link
        href={localePath(lang, "/registro")}
        className="flex h-11 items-center rounded-xl bg-var px-5 text-bg transition hover:brightness-110"
      >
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
            {t.nav.myProfile}{" "}
            <span className="text-muted">@{profile.username}</span>
          </span>
          <span className="text-var">
            {profile.totalPoints.toLocaleString(LOCALE_TAGS[lang])}{" "}
            {t.common.pts}
          </span>
        </Link>
      </div>
    );
  }
  return (
    <div className="grid gap-2 font-semibold">
      <Link
        href={localePath(lang, "/registro")}
        className="rounded-xl bg-var px-4 py-3.5 text-center text-bg"
      >
        {t.nav.signUp}
      </Link>
      <Link
        href={localePath(lang, "/entrar")}
        className="rounded-xl border border-line bg-surface px-4 py-3.5 text-center"
      >
        {t.nav.signIn}
      </Link>
    </div>
  );
}

/**
 * Racha del reto diario: icono y número (el texto va en el título y para lectores de pantalla).
 * Verde si ya jugó hoy; ámbar y enlazada al reto si aún no, para no perderla.
 */
function StreakChip({
  profile,
  lang,
  t,
  wide = false,
}: {
  profile: Profile;
  lang: Locale;
  t: Dictionary;
  wide?: boolean;
}) {
  const { streak, playedToday } = dailyStreakToday(
    profile.currentStreak,
    profile.lastDailyDate,
  );
  const label = `${streak} ${streak === 1 ? t.streak.dayOne : t.streak.dayOther}`;
  const base = `flex h-11 items-center justify-center gap-1.5 rounded-xl border px-3 ${wide ? "w-full" : ""}`;

  if (playedToday) {
    return (
      <span
        className={`${base} border-var/40 bg-ok-bg text-var`}
        title={t.streak.playedTitle}
      >
        <FlameIcon className="size-4" />
        <span className="font-display text-lg leading-none">{streak}</span>
        {wide ? (
          <span className="text-sm font-semibold">
            {streak === 1 ? t.streak.dayOne : t.streak.dayOther} ·{" "}
            {t.streak.doneToday}
          </span>
        ) : (
          <span className="sr-only">{`${label}. ${t.streak.playedTitle}`}</span>
        )}
      </span>
    );
  }
  const hint =
    streak > 0 ? fmt(t.streak.keepTitle, { n: streak }) : t.streak.startTitle;
  return (
    <Link
      href={localePath(lang, "/jugar/diario")}
      className={`${base} border-[#f5c542]/50 bg-[#f5c542]/10 text-[#f5c542] transition hover:border-[#f5c542]`}
      title={hint}
    >
      <FlameIcon className="size-4" />
      <span className="font-display text-lg leading-none">{streak}</span>
      {wide ? (
        <span className="text-sm font-bold">
          {streak > 0 ? t.streak.playToday : t.streak.start}
        </span>
      ) : (
        <span className="sr-only">{hint}</span>
      )}
    </Link>
  );
}
