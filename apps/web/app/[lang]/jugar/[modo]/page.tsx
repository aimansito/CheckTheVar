import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Corners } from "@/components/brand/Logo";
import { Game } from "@/components/game/Game";
import { GridGame } from "@/components/game/GridGame";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { ModeAbout } from "@/components/seo/ModeAbout";
import { getCurrentProfile } from "@/lib/auth";
import { MODES, modeByPath, type ModeInfo } from "@/lib/game/modes";
import { LOCALES, getDictionary, langFromParams, localePath, type Dictionary, type Locale } from "@/lib/i18n";

export function generateStaticParams() {
  return LOCALES.flatMap((lang) => MODES.filter((m) => m.available).map((m) => ({ lang, modo: m.path })));
}

export async function generateMetadata({ params }: PageProps<"/[lang]/jugar/[modo]">): Promise<Metadata> {
  const lang = await langFromParams(params);
  const info = modeByPath((await params).modo);
  const seo = info && getDictionary(lang).seo.modes[info.slug];
  return info && seo ? pageMetadata(lang, `/jugar/${info.path}`, seo.title, seo.description) : {};
}

export default async function ModePage({ params }: PageProps<"/[lang]/jugar/[modo]">) {
  const lang = await langFromParams(params);
  const t = getDictionary(lang);
  // El modo se conoce al compilar (generateStaticParams): el texto para buscadores va fuera del Suspense.
  const info = modeByPath((await params).modo);
  return (
    <>
      <SiteHeader lang={lang} />
      <main className="flex flex-1 flex-col">
        <Suspense fallback={<p className="py-16 text-center text-muted">{t.play.checking}</p>}>
          <ModeContent params={params} lang={lang} t={t} />
        </Suspense>
        {info?.available && <ModeAbout info={info} lang={lang} t={t} />}
      </main>
      <SiteFooter lang={lang} />
    </>
  );
}

async function ModeContent({ params, lang, t }: { params: PageProps<"/[lang]/jugar/[modo]">["params"]; lang: Locale; t: Dictionary }) {
  const info = modeByPath((await params).modo);
  if (!info || !info.available) notFound();
  const profile = await getCurrentProfile();
  if (info.slug === "grid" && profile) return <GridGame />;
  if (info.free || profile) return <Game mode={info.slug} defaultDifficulty={profile?.difficulty} />;
  return <AccountGate info={info} lang={lang} t={t} />;
}

/** Modos con cuenta: si no hay sesión, invita a registrarse en vez de dar un 401. */
function AccountGate({ info, lang, t }: { info: ModeInfo; lang: Locale; t: Dictionary }) {
  const text = t.modes[info.slug] ?? info;
  return (
    <div className="mx-auto w-full max-w-md px-4 py-12">
      <div className="scanlines relative overflow-hidden rounded-2xl border border-line bg-screen p-6 text-center">
        <Corners />
        <p className="relative text-xs font-bold uppercase tracking-wider text-var">{t.play.onlyAccount}</p>
        <h1 className="relative mt-2 font-display text-4xl uppercase">{text.name}</h1>
        <p className="relative mt-3 text-sm text-muted">{text.howTo}</p>
        <p className="relative mt-3 text-sm text-muted">{t.play.gateText}</p>
        <div className="relative mt-5 flex flex-wrap justify-center gap-3">
          <Link href={localePath(lang, "/registro")} className="rounded-xl bg-var px-6 py-3.5 font-bold text-bg">
            {t.common.createAccountFree}
          </Link>
          <Link href={localePath(lang, "/entrar")} className="rounded-xl border border-line bg-surface px-6 py-3.5 font-bold">
            {t.common.haveAccount}
          </Link>
        </div>
      </div>
      <p className="mt-6 text-center text-sm text-muted">
        {t.play.noAccountA}{" "}
        <Link href={localePath(lang, "/jugar/diario")} className="font-semibold text-text underline">
          {t.play.noAccountLink}
        </Link>
        .
      </p>
    </div>
  );
}
