import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Corners } from "@/components/brand/Logo";
import { TrophyIcon } from "@/components/icons";
import { InviteShare } from "@/components/leagues/LeagueForms";
import { formatWhen } from "@/lib/format";
import { LOCALE_TAGS, fmt, getDictionary, langFromParams, localePath, type Dictionary, type Locale } from "@/lib/i18n";
import { leaveLeague } from "@/lib/league-actions";
import { currentUserId, viewLeague, type FixtureRow, type LeagueView } from "@/lib/leagues";

export async function generateMetadata({ params }: PageProps<"/[lang]/ligas/[id]">): Promise<Metadata> {
  return { title: getDictionary(await langFromParams(params)).leagues.leagueTitle, robots: { index: false, follow: false } };
}

/** Idioma y textos que necesitan todos los bloques de la página. */
type Ctx = { lang: Locale; t: Dictionary; n: (v: number) => string; when: (iso: string | null | undefined) => string };

/** Cabecera, pie y Suspense van en layout.tsx: aquí ya se puede leer el id de la ruta. */
export default async function LeaguePage({ params, searchParams }: PageProps<"/[lang]/ligas/[id]">) {
  const lang = await langFromParams(params);
  const t = getDictionary(lang);
  const tag = LOCALE_TAGS[lang];
  const ctx: Ctx = { lang, t, n: (v) => v.toLocaleString(tag), when: (iso) => formatWhen(iso, tag) };
  return <LeagueContent params={params} searchParams={searchParams} ctx={ctx} />;
}

async function LeagueContent({
  params,
  searchParams,
  ctx,
}: {
  params: PageProps<"/[lang]/ligas/[id]">["params"];
  searchParams: PageProps<"/[lang]/ligas/[id]">["searchParams"];
  ctx: Ctx;
}) {
  const { lang, t } = ctx;
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  const leagueId = Number(id);
  if (!Number.isInteger(leagueId) || leagueId <= 0) notFound();
  const userId = await currentUserId();
  if (!userId) redirect(localePath(lang, `/entrar?next=/ligas/${leagueId}`));
  const l = await viewLeague(userId, leagueId);
  if (!l) notFound();
  const level = l.difficulty && l.difficulty in t.levels ? fmt(t.levels.label, { name: t.levels[l.difficulty as "normal"].name }) : "";

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-10">
      <Link href={localePath(lang, "/ligas")} className="text-sm font-semibold text-muted hover:text-text">
        {t.leagues.back}
      </Link>
      <p className="mt-4 text-sm font-bold uppercase tracking-wider text-var">
        {fmt(t.leagues.season, { n: l.season.number })} · {l.format === "head_to_head" ? t.leagues.h2h : t.leagues.byPoints} · {level}
      </p>
      <h1 className="font-display text-5xl uppercase leading-none sm:text-6xl">{l.name}</h1>
      <p className="mt-2 text-sm text-muted">{fmt(t.leagues.membersCount, { n: l.members.length, max: l.maxMembers })}</p>

      {(sp.nueva || l.members.length < 2) && (
        <div className="mt-6 rounded-2xl border border-var bg-ok-bg p-5">
          <p className="font-bold">{sp.nueva ? t.leagues.created : t.leagues.needRivals}</p>
          <p className="mt-1 text-sm text-muted">{t.leagues.inviteText}</p>
          <div className="mt-4">
            <InviteShare code={l.inviteCode} leagueName={l.name} />
          </div>
        </div>
      )}

      {l.champion && (
        <p className="mt-6 inline-flex items-center gap-2 rounded-md bg-var px-3 py-1 text-sm font-extrabold text-bg">
          <TrophyIcon className="size-4" />
          {fmt(t.leagues.champion, { name: l.champion })}
        </p>
      )}

      <div className="mt-8 grid grid-cols-[minmax(0,1fr)] gap-8 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="min-w-0 space-y-8">
          <CurrentMatchday l={l} ctx={ctx} />
          <Standings l={l} ctx={ctx} />
          {l.last && <LastMatchday l={l} ctx={ctx} />}
        </div>
        <aside className="min-w-0 space-y-8">
          <Calendar l={l} ctx={ctx} />
          <Members l={l} ctx={ctx} />
        </aside>
      </div>
    </div>
  );
}

function CurrentMatchday({ l, ctx }: { l: LeagueView; ctx: Ctx }) {
  const { lang, t, n, when } = ctx;
  const c = l.current;
  if (!c) {
    const next = l.matchdays.find((m) => m.status === "scheduled");
    return (
      <section className="rounded-2xl border border-line bg-surface p-6">
        <h2 className="font-display text-3xl uppercase">{t.leagues.noOpen}</h2>
        <p className="mt-2 text-muted">{next ? fmt(t.leagues.opens, { n: next.number, when: when(next.opensAt) }) : t.leagues.seasonOver}</p>
      </section>
    );
  }
  const myFixture = c.fixtures.find((f) => f.homeIsMe || f.awayIsMe);
  const me = c.results.find((r) => r.isMe);
  return (
    <section className="scanlines relative overflow-hidden rounded-2xl border border-line bg-screen px-8 py-10 sm:px-10">
      <Corners />
      <p className="relative text-xs font-bold uppercase tracking-wider text-var">{fmt(t.leagues.closes, { n: c.number, when: when(c.closesAt) })}</p>
      <h2 className="relative mt-1 font-display text-5xl uppercase">{c.theme ?? t.common.mixed}</h2>
      <p className="relative mt-1 text-sm text-muted">{fmt(t.leagues.questionsInfo, { n: c.questions })}</p>

      {myFixture && <FixtureLine f={myFixture} ctx={ctx} />}

      <div className="relative mt-5">
        {c.myStatus === "played" ? (
          <p className="text-lg">
            {t.leagues.playedLine}{" "}
            <span className="font-display text-2xl text-var">
              {me ? n(me.score) : ""} {t.common.pts}
            </span>{" "}
            · {fmt(t.leagues.hits, { n: me?.correct ?? 0 })}
          </p>
        ) : (
          <Link href={localePath(lang, `/ligas/${l.id}/jornada`)} className="inline-block rounded-xl bg-var px-6 py-3.5 font-bold text-bg hover:brightness-110">
            {c.myStatus === "playing" ? t.leagues.continue : t.leagues.playMatchday}
          </Link>
        )}
      </div>

      {c.results.length > 0 && (
        <ol className="relative mt-5 divide-y divide-line/60 border-t border-line/60">
          {c.results.map((r, i) => (
            <li key={r.userId} className={`flex items-center gap-3 py-2.5 text-sm ${r.isMe ? "text-var" : ""}`}>
              <span className="w-5 font-bold text-muted">{i + 1}</span>
              <span className="flex-1 font-semibold">@{r.username}</span>
              {!r.finished && <span className="text-xs text-muted">{t.leagues.playing}</span>}
              <span className="font-bold tabular-nums">{n(r.score)}</span>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

function FixtureLine({ f, ctx }: { f: FixtureRow; ctx: Ctx }) {
  const { t, n } = ctx;
  if (!f.away) {
    return <p className="relative mt-4 text-sm text-muted">{f.homeIsMe ? t.leagues.rest : fmt(t.leagues.restsOther, { name: f.home })}</p>;
  }
  const score = (v: number | null) => (v == null ? "–" : n(v));
  return (
    <div className="relative mt-4 grid grid-cols-[1fr_auto_1fr] items-center gap-3 rounded-xl border border-line bg-surface px-4 py-3">
      <span className={`truncate font-semibold ${f.homeIsMe ? "text-var" : ""}`}>@{f.home}</span>
      <span className="font-display text-xl tabular-nums">
        {score(f.homeScore)} - {score(f.awayScore)}
      </span>
      <span className={`truncate text-right font-semibold ${f.awayIsMe ? "text-var" : ""}`}>@{f.away}</span>
    </div>
  );
}

function Standings({ l, ctx }: { l: LeagueView; ctx: Ctx }) {
  const { t, n } = ctx;
  const h2h = l.format === "head_to_head";
  const closed = l.matchdays.filter((m) => m.status === "closed").length;
  return (
    <section className="rounded-2xl border border-line bg-surface p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <h2 className="font-display text-2xl uppercase">
          {t.leagues.standings}
          {closed ? <span className="text-var"> · {fmt(t.leagues.matchday, { n: closed })}</span> : null}
        </h2>
        <span className="text-xs text-muted">{closed ? "" : t.leagues.updatesOnClose}</span>
      </div>
      <div className="mt-4 overflow-x-auto">
        <table className="w-full min-w-[360px] text-sm">
          <thead className="text-left text-xs uppercase text-muted">
            <tr>
              <th className="pb-2 font-semibold">#</th>
              <th className="pb-2 font-semibold">{t.leagues.colPlayer}</th>
              <th className="pb-2 text-right font-semibold">{t.leagues.colPlayed}</th>
              {h2h && (
                <>
                  <th className="pb-2 text-right font-semibold">{t.leagues.colWon}</th>
                  <th className="pb-2 text-right font-semibold">{t.leagues.colDrawn}</th>
                  <th className="pb-2 text-right font-semibold">{t.leagues.colLost}</th>
                </>
              )}
              <th className="pb-2 text-right font-semibold">{h2h ? t.leagues.colGoals : t.leagues.colPts}</th>
              {h2h && <th className="pb-2 text-right font-semibold">{t.leagues.colPts}</th>}
            </tr>
          </thead>
          <tbody className="tabular-nums">
            {l.standings.map((r) => (
              <tr key={r.userId} className={`border-t border-line/60 ${r.isMe ? "text-var" : ""}`}>
                <td className="py-2.5 font-bold">{r.position}</td>
                <td className="py-2.5 font-semibold">@{r.username}</td>
                <td className="py-2.5 text-right">{r.played}</td>
                {h2h && (
                  <>
                    <td className="py-2.5 text-right">{r.won}</td>
                    <td className="py-2.5 text-right">{r.drawn}</td>
                    <td className="py-2.5 text-right">{r.lost}</td>
                  </>
                )}
                <td className="py-2.5 text-right">{n(r.totalScore)}</td>
                {h2h && <td className="py-2.5 text-right font-bold">{r.points}</td>}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {h2h && <p className="mt-3 text-xs text-muted">{t.leagues.goalsNote}</p>}
    </section>
  );
}

function LastMatchday({ l, ctx }: { l: LeagueView; ctx: Ctx }) {
  const { t, n } = ctx;
  const last = l.last!;
  return (
    <section className="rounded-2xl border border-line bg-surface p-5">
      <h2 className="font-display text-2xl uppercase">
        {fmt(t.leagues.matchday, { n: last.number })} · <span className="text-var">{last.theme ?? t.common.mixed}</span>
      </h2>
      {last.fixtures.length > 0 ? (
        <div className="mt-2 space-y-2">
          {last.fixtures.map((f, i) => (
            <FixtureLine key={i} f={f} ctx={ctx} />
          ))}
        </div>
      ) : (
        <ol className="mt-3 divide-y divide-line/60">
          {last.results.map((r, i) => (
            <li key={r.username} className={`flex items-center gap-3 py-2.5 text-sm ${r.isMe ? "text-var" : ""}`}>
              <span className="w-5 font-bold text-muted">{i + 1}</span>
              <span className="flex-1 font-semibold">@{r.username}</span>
              {!r.played && <span className="text-xs text-muted">{t.leagues.didNotPlay}</span>}
              <span className="font-bold tabular-nums">{n(r.score)}</span>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

function Calendar({ l, ctx }: { l: LeagueView; ctx: Ctx }) {
  const { t, when } = ctx;
  return (
    <section className="rounded-2xl border border-line bg-surface p-5">
      <h2 className="font-display text-2xl uppercase">{t.leagues.calendar}</h2>
      <ol className="mt-3 space-y-1 text-sm">
        {l.matchdays.map((m) => (
          <li key={m.id} className={`flex items-center gap-3 rounded-lg px-2 py-1.5 ${m.status === "open" ? "bg-ok-bg text-text" : "text-muted"}`}>
            <span className="w-8 font-bold">J{m.number}</span>
            <span className="flex-1 font-semibold">{m.theme ?? (m.status === "scheduled" ? t.leagues.toReveal : t.common.mixed)}</span>
            <span className="text-xs">{m.status === "closed" ? t.leagues.closed : when(m.status === "open" ? m.closesAt : m.opensAt)}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}

function Members({ l, ctx }: { l: LeagueView; ctx: Ctx }) {
  const { lang, t } = ctx;
  return (
    <section className="rounded-2xl border border-line bg-surface p-5">
      <h2 className="font-display text-2xl uppercase">{t.leagues.squad}</h2>
      <ul className="mt-3 flex flex-wrap gap-2">
        {l.members.map((m) => (
          <li key={m.userId} className={`rounded-md border border-line px-2.5 py-1 text-sm font-semibold ${m.isMe ? "text-var" : ""}`}>
            @{m.username}
            {m.role === "owner" && <span className="ml-1 text-xs text-muted">{t.leagues.owner}</span>}
          </li>
        ))}
      </ul>
      <p className="mt-5 text-sm font-semibold">{t.leagues.invite}</p>
      <div className="mt-2">
        <InviteShare code={l.inviteCode} leagueName={l.name} />
      </div>
      <form action={leaveLeague} className="mt-6">
        <input type="hidden" name="leagueId" value={l.id} />
        <input type="hidden" name="lang" value={lang} />
        <button className="rounded-xl border border-line bg-surface px-5 py-3 text-sm font-bold hover:border-ko">
          {l.isOwner ? t.leagues.delete : t.leagues.leave}
        </button>
        {l.isOwner && <p className="mt-2 text-xs text-muted">{t.leagues.trophiesStay}</p>}
      </form>
    </section>
  );
}
