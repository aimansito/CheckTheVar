import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import Link from "next/link";
import { Suspense } from "react";
import { ArrowRightIcon } from "@/components/icons";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { getCurrentProfile } from "@/lib/auth";
import { todayInSpain } from "@/lib/dates";
import { getDailyLeaderboard } from "@/lib/game/service";
import { LOCALE_TAGS, fmt, getDictionary, langFromParams, localePath, type Dictionary, type Locale } from "@/lib/i18n";

export async function generateMetadata({ params }: PageProps<"/[lang]/ranking">): Promise<Metadata> {
  const lang = await langFromParams(params);
  const t = getDictionary(lang);
  return pageMetadata(lang, "/ranking", t.seo.ranking.title, t.ranking.metaDescription);
}

export default async function RankingPage({ params, searchParams }: PageProps<"/[lang]/ranking">) {
  const lang = await langFromParams(params);
  const t = getDictionary(lang);
  return (
    <>
      <SiteHeader lang={lang} />
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-10">
        <p className="text-sm font-bold uppercase tracking-wider text-var">{t.ranking.kicker}</p>
        <h1 className="font-display text-5xl uppercase">{t.ranking.title}</h1>
        <Suspense fallback={<p className="mt-6 text-muted">{t.common.reviewing}</p>}>
          <Leaderboard searchParams={searchParams} lang={lang} t={t} />
        </Suspense>
      </main>
      <SiteFooter lang={lang} />
    </>
  );
}

async function Leaderboard({ searchParams, lang, t }: { searchParams: PageProps<"/[lang]/ranking">["searchParams"]; lang: Locale; t: Dictionary }) {
  const [sp, profile] = await Promise.all([searchParams, getCurrentProfile()]);
  const friends = sp.ver === "amigos";
  const date = todayInSpain();
  const tag = LOCALE_TAGS[lang];
  const n = (v: number) => v.toLocaleString(tag);
  const href = (p: string) => localePath(lang, p);
  const tab = (active: boolean) =>
    `rounded-lg px-4 py-2 text-sm font-bold transition ${active ? "bg-var text-bg" : "border border-line bg-surface text-muted hover:text-text"}`;

  const tabs = (
    <div className="mt-6 flex gap-2" role="tablist">
      <Link href={href("/ranking")} className={tab(!friends)} role="tab" aria-selected={!friends}>
        {t.ranking.global}
      </Link>
      <Link href={href("/ranking?ver=amigos")} className={tab(friends)} role="tab" aria-selected={friends}>
        {t.ranking.friends}
      </Link>
    </div>
  );

  if (friends && !profile) {
    return (
      <>
        {tabs}
        <Notice>
          <Link href={href("/entrar?next=/ranking?ver=amigos")} className="font-bold text-var hover:underline">
            {t.common.signIn}
          </Link>{" "}
          {t.ranking.signInFriends}
        </Notice>
      </>
    );
  }

  const lb = await getDailyLeaderboard(date, profile?.id ?? null, friends ? "friends" : "global");
  const meInTable = lb.rows.some((r) => r.isMe);
  const youAre = (pos: number) => (
    <>
      {t.ranking.youAreA}
      {t.ranking.youAreA.endsWith("#") ? "" : " "}
      <span className="text-var">{n(pos)}</span> {fmt(t.ranking.youAreB, { total: n(lb.total) })}
    </>
  );

  return (
    <>
      <p className="mt-2 text-muted">
        {lb.number ? `${fmt(t.ranking.challenge, { n: lb.number })} · ` : ""}
        {new Date(`${date}T12:00:00Z`).toLocaleDateString(tag, { weekday: "long", day: "numeric", month: "long" })} · {n(lb.total)}{" "}
        {lb.total === 1 ? t.common.player : t.common.players}
      </p>
      {tabs}

      {lb.me ? (
        <div className="mt-6 rounded-2xl border border-var/60 bg-ok-bg/50 p-5">
          <p className="font-display text-3xl uppercase">{youAre(lb.me.position)}</p>
          <p className="mt-1 text-sm text-muted">{fmt(t.ranking.yourLine, { s: n(lb.me.score), c: lb.me.correct })}</p>
        </div>
      ) : profile ? (
        <Notice>
          {t.ranking.notPlayed}{" "}
          <Link href={href("/jugar/diario")} className="inline-flex items-center gap-1 font-bold text-var hover:underline">
            {t.ranking.playIt}
            <ArrowRightIcon className="size-4" />
          </Link>
        </Notice>
      ) : (
        <Notice>
          {t.ranking.guestsA}{" "}
          <Link href={href("/registro")} className="font-bold text-var hover:underline">
            {t.common.createAccountFree}
          </Link>{" "}
          {t.ranking.guestsB}
        </Notice>
      )}

      {lb.rows.length ? (
        <ol className="mt-6 divide-y divide-line/60 overflow-hidden rounded-2xl border border-line bg-surface">
          {lb.rows.map((r, i) => (
            <li key={`${r.username}-${i}`} className={`flex items-center gap-4 px-4 py-3 ${r.isMe ? "bg-ok-bg/60" : ""}`}>
              <span className={`w-10 font-display text-2xl tabular-nums ${r.position <= 3 ? "text-var" : "text-muted"}`}>{r.position}</span>
              <span className="min-w-0 flex-1 truncate font-semibold">
                @{r.username}
                {r.isMe && <span className="ml-2 text-xs font-bold uppercase text-var">{t.common.you}</span>}
              </span>
              <span className="hidden text-sm text-muted sm:inline">{r.correct}/10</span>
              <span className="w-20 text-right font-display text-xl tabular-nums">{n(r.score)}</span>
            </li>
          ))}
          {lb.me && !meInTable && (
            <li className="flex items-center gap-4 border-t-2 border-var/40 bg-ok-bg/60 px-4 py-3">
              <span className="w-10 font-display text-2xl tabular-nums text-var">{lb.me.position}</span>
              <span className="flex-1 font-semibold">
                {t.common.you} <span className="text-xs text-muted">(@{profile?.username})</span>
              </span>
              <span className="hidden text-sm text-muted sm:inline">{lb.me.correct}/10</span>
              <span className="w-20 text-right font-display text-xl tabular-nums">{n(lb.me.score)}</span>
            </li>
          )}
        </ol>
      ) : (
        <Notice>{friends ? t.ranking.noneFriends : t.ranking.none}</Notice>
      )}
      <p className="mt-4 text-xs text-muted">{t.ranking.footnote}</p>
    </>
  );
}

function Notice({ children }: { children: React.ReactNode }) {
  return <p className="mt-6 rounded-2xl border border-line bg-surface p-5 text-sm">{children}</p>;
}
