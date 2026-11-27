import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { getCurrentProfile } from "@/lib/auth";
import { todayInSpain } from "@/lib/dates";
import { getDailyLeaderboard } from "@/lib/game/service";

export const metadata: Metadata = {
  title: "Ranking del reto diario",
  description: "Clasificación de hoy del reto diario de CHECK THE VAR: global y entre tus amigos de liga.",
};

export default function RankingPage({ searchParams }: PageProps<"/ranking">) {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-10">
        <p className="text-sm font-bold uppercase tracking-wider text-var">Reto diario</p>
        <h1 className="font-display text-5xl uppercase">Ranking de hoy</h1>
        <Suspense fallback={<p className="mt-6 text-muted">Revisando la jugada…</p>}>
          <Leaderboard searchParams={searchParams} />
        </Suspense>
      </main>
      <SiteFooter />
    </>
  );
}

async function Leaderboard({ searchParams }: { searchParams: PageProps<"/ranking">["searchParams"] }) {
  const [sp, profile] = await Promise.all([searchParams, getCurrentProfile()]);
  const friends = sp.ver === "amigos";
  const date = todayInSpain();
  const tab = (active: boolean) =>
    `rounded-lg px-4 py-2 text-sm font-bold transition ${active ? "bg-var text-bg" : "border border-line bg-surface text-muted hover:text-text"}`;

  const tabs = (
    <div className="mt-6 flex gap-2" role="tablist">
      <Link href="/ranking" className={tab(!friends)} role="tab" aria-selected={!friends}>
        Global
      </Link>
      <Link href="/ranking?ver=amigos" className={tab(friends)} role="tab" aria-selected={friends}>
        Amigos de tus ligas
      </Link>
    </div>
  );

  if (friends && !profile) {
    return (
      <>
        {tabs}
        <Notice>
          <Link href="/entrar?next=/ranking?ver=amigos" className="font-bold text-var hover:underline">
            Inicia sesión
          </Link>{" "}
          para ver cómo vas contra los miembros de tus ligas.
        </Notice>
      </>
    );
  }

  const lb = await getDailyLeaderboard(date, profile?.id ?? null, friends ? "friends" : "global");
  const meInTable = lb.rows.some((r) => r.isMe);

  return (
    <>
      <p className="mt-2 text-muted">
        {lb.number ? `Reto #${lb.number} · ` : ""}
        {new Date(`${date}T12:00:00Z`).toLocaleDateString("es-ES", { weekday: "long", day: "numeric", month: "long" })} ·{" "}
        {lb.total.toLocaleString("es-ES")} {lb.total === 1 ? "jugador" : "jugadores"}
      </p>
      {tabs}

      {lb.me ? (
        <div className="mt-6 rounded-2xl border border-var/60 bg-ok-bg/50 p-5">
          <p className="font-display text-3xl uppercase">
            Eres el <span className="text-var">{lb.me.position.toLocaleString("es-ES")}</span> de {lb.total.toLocaleString("es-ES")}
          </p>
          <p className="mt-1 text-sm text-muted">
            {lb.me.score.toLocaleString("es-ES")} puntos · {lb.me.correct} goles confirmados
          </p>
        </div>
      ) : profile ? (
        <Notice>
          Aún no has jugado el reto de hoy.{" "}
          <Link href="/jugar/diario" className="font-bold text-var hover:underline">
            Juégalo y entra en el ranking →
          </Link>
        </Notice>
      ) : (
        <Notice>
          Los invitados no salen en el ranking.{" "}
          <Link href="/registro" className="font-bold text-var hover:underline">
            Crea una cuenta gratis
          </Link>{" "}
          y compite cada día.
        </Notice>
      )}

      {lb.rows.length ? (
        <ol className="mt-6 divide-y divide-line/60 overflow-hidden rounded-2xl border border-line bg-surface">
          {lb.rows.map((r, i) => (
            <li key={`${r.username}-${i}`} className={`flex items-center gap-4 px-4 py-3 ${r.isMe ? "bg-ok-bg/60" : ""}`}>
              <span className={`w-10 font-display text-2xl tabular-nums ${r.position <= 3 ? "text-var" : "text-muted"}`}>{r.position}</span>
              <span className="min-w-0 flex-1 truncate font-semibold">
                @{r.username}
                {r.isMe && <span className="ml-2 text-xs font-bold uppercase text-var">Tú</span>}
              </span>
              <span className="hidden text-sm text-muted sm:inline">{r.correct}/10</span>
              <span className="w-20 text-right font-display text-xl tabular-nums">{r.score.toLocaleString("es-ES")}</span>
            </li>
          ))}
          {lb.me && !meInTable && (
            <li className="flex items-center gap-4 border-t-2 border-var/40 bg-ok-bg/60 px-4 py-3">
              <span className="w-10 font-display text-2xl tabular-nums text-var">{lb.me.position}</span>
              <span className="flex-1 font-semibold">
                Tú <span className="text-xs text-muted">(@{profile?.username})</span>
              </span>
              <span className="hidden text-sm text-muted sm:inline">{lb.me.correct}/10</span>
              <span className="w-20 text-right font-display text-xl tabular-nums">{lb.me.score.toLocaleString("es-ES")}</span>
            </li>
          )}
        </ol>
      ) : (
        <Notice>
          {friends ? "Ningún miembro de tus ligas ha terminado todavía el reto de hoy." : "Nadie ha terminado todavía el reto de hoy. ¡Sé el primero!"}
        </Notice>
      )}
      <p className="mt-4 text-xs text-muted">Se ordena por puntos. Con los mismos puntos, se comparte el puesto.</p>
    </>
  );
}

function Notice({ children }: { children: React.ReactNode }) {
  return <p className="mt-6 rounded-2xl border border-line bg-surface p-5 text-sm">{children}</p>;
}
