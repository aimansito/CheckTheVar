"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { GridCriterion, GridGuessResult, GridPlayerOption, GridState } from "@checkthevar/shared";
import { useI18n } from "@/components/i18n/I18nProvider";
import { CheckIcon, ShareIcon, XIcon } from "@/components/icons";
import { fmt } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/dictionaries/es";

/**
 * Grid diario 3×3. La UI no corrige nada: cada intento lo decide el servidor (/api/grid/guess)
 * y las respuestas posibles solo llegan con la partida terminada.
 */

async function api<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, { ...init, headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) }, cache: "no-store" });
  const body = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) throw new Error(body.error ?? "server_error");
  return body;
}

/** Texto de una fila o columna en el idioma de la página. */
function criterionText(c: GridCriterion, t: Dictionary, lang: string): { kicker: string; label: string } {
  if (c.kind === "club") return { kicker: t.grid.playedFor, label: c.name };
  if (c.kind === "award") return { kicker: t.grid.won, label: t.grid.awards[c.slug] ?? c.name };
  let label = lang === "es" ? c.name : c.nameEn;
  if (lang === "pt") {
    try {
      label = new Intl.DisplayNames(["pt-BR"], { type: "region" }).of(c.code) ?? c.nameEn;
    } catch {
      label = c.nameEn; // códigos que no son ISO (p. ej. GB-ENG)
    }
  }
  return { kicker: t.grid.nationality, label };
}

export function GridGame() {
  const { t, lang, href } = useI18n();
  const [state, setState] = useState<GridState | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [picking, setPicking] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const errorText = (code: string) => t.grid.errors[code] ?? t.game.errors[code] ?? t.game.errors.server_error!;

  const load = async () => {
    try {
      setState(await api<GridState>("/api/grid"));
    } catch (err) {
      setError(errorText(err instanceof Error ? err.message : "server_error"));
    }
  };

  useEffect(() => {
    // Carga inicial: el estado llega del servidor (no se actualiza de forma síncrona).
    queueMicrotask(() => void load());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (error) return <Centered>{error}</Centered>;
  if (!state) return <Centered>{t.grid.loading}</Centered>;

  const finished = state.play?.status === "finished";
  const guessesLeft = state.play?.guessesLeft ?? 9;
  const cells = state.play?.cells ?? Array.from({ length: 9 }, () => null);
  const filled = cells.filter(Boolean).length;

  const guess = async (cell: number, player: GridPlayerOption) => {
    setBusy(true);
    setFeedback(null);
    try {
      const r = await api<GridGuessResult>("/api/grid/guess", { method: "POST", body: JSON.stringify({ cell, playerId: player.id }) });
      setFeedback({ ok: r.correct, text: fmt(r.correct ? t.grid.correct : t.grid.wrong, { name: player.name }) });
      setPicking(null);
      await load();
    } catch (err) {
      setFeedback({ ok: false, text: errorText(err instanceof Error ? err.message : "server_error") });
    } finally {
      setBusy(false);
    }
  };

  const giveUp = async () => {
    if (!confirm(t.grid.confirmGiveUp)) return;
    setFeedback(null);
    try {
      setState(await api<GridState>("/api/grid/surrender", { method: "POST" }));
    } catch (err) {
      setFeedback({ ok: false, text: errorText(err instanceof Error ? err.message : "server_error") });
    }
  };

  return (
    <div className="mx-auto w-full max-w-2xl px-4 py-8">
      <div className="text-center">
        <p className="text-sm font-bold uppercase tracking-wider text-var">{fmt(t.grid.number, { n: state.number })}</p>
        <h1 className="font-display text-5xl uppercase leading-none">{t.grid.title}</h1>
        <p className="mx-auto mt-3 max-w-lg text-sm text-muted">{t.grid.help}</p>
      </div>

      {/* Cuadrícula: esquina + 3 columnas; cada fila con su cabecera */}
      <div className="mt-8 grid grid-cols-[minmax(0,0.85fr)_repeat(3,minmax(0,1fr))] gap-1.5 sm:gap-2">
        <div className="flex flex-col items-center justify-center rounded-xl text-center" aria-live="polite">
          <span className="font-display text-3xl leading-none text-var">{guessesLeft}</span>
          <span className="text-[10px] font-bold uppercase tracking-wider text-muted">{fmt(t.grid.guessesLeft, { n: "" }).replace(/[:\s]+$/, "")}</span>
        </div>
        {state.cols.map((c, i) => (
          <Header key={`c${i}`} c={c} t={t} lang={lang} />
        ))}
        {state.rows.map((r, ri) => (
          <RowCells key={`r${ri}`}>
            <Header c={r} t={t} lang={lang} />
            {[0, 1, 2].map((ci) => {
              const idx = ri * 3 + ci;
              const cell = cells[idx];
              return (
                <button
                  key={idx}
                  data-cell={idx}
                  type="button"
                  disabled={finished || !!cell || busy}
                  onClick={() => {
                    setFeedback(null);
                    setPicking(idx);
                  }}
                  className={`relative flex aspect-square flex-col items-center justify-center rounded-xl border-2 p-1.5 text-center transition ${
                    cell
                      ? "border-var bg-ok-bg"
                      : finished
                        ? "border-line bg-surface/40"
                        : "border-line bg-surface hover:border-var"
                  }`}
                  aria-label={cell ? cell.name : t.grid.emptyCell}
                >
                  {cell ? (
                    <>
                      <span className="line-clamp-2 text-xs font-bold leading-tight sm:text-sm">{cell.name}</span>
                      {cell.rarity != null && finished && (
                        <span className="mt-1 text-[10px] font-semibold text-var">{fmt(t.grid.rarity, { p: cell.rarity })}</span>
                      )}
                    </>
                  ) : finished ? (
                    <XIcon className="size-5 text-muted" />
                  ) : (
                    <span className="font-display text-3xl leading-none text-muted">+</span>
                  )}
                </button>
              );
            })}
          </RowCells>
        ))}
      </div>

      {feedback && (
        <p
          role="status"
          className={`mt-4 rounded-xl border px-4 py-3 text-center text-sm font-semibold ${feedback.ok ? "border-var bg-ok-bg" : "border-ko bg-ko-bg"}`}
        >
          {feedback.text}
        </p>
      )}

      {!finished && state.play && (
        <p className="mt-6 text-center">
          <button type="button" onClick={giveUp} className="text-xs font-semibold text-muted underline-offset-2 hover:text-ko hover:underline">
            {t.grid.giveUp}
          </button>
        </p>
      )}

      {finished && state.play && <Finished state={state} filled={filled} t={t} lang={lang} href={href} />}

      {picking !== null && (
        <Picker
          title={`${criterionText(state.rows[Math.floor(picking / 3)]!, t, lang).label} × ${criterionText(state.cols[picking % 3]!, t, lang).label}`}
          busy={busy}
          onPick={(p) => guess(picking, p)}
          onClose={() => setPicking(null)}
          t={t}
        />
      )}
    </div>
  );
}

function RowCells({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}

function Header({ c, t, lang }: { c: GridCriterion; t: Dictionary; lang: string }) {
  const { kicker, label } = criterionText(c, t, lang);
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-line bg-screen px-1 py-2 text-center">
      <span className="text-[9px] font-bold uppercase tracking-wider text-muted sm:text-[10px]">{kicker}</span>
      <span className="mt-0.5 line-clamp-2 font-display text-sm uppercase leading-tight sm:text-lg">{label}</span>
    </div>
  );
}

function Centered({ children }: { children: React.ReactNode }) {
  return <div className="mx-auto flex min-h-[50vh] max-w-md items-center justify-center px-4 text-center text-muted">{children}</div>;
}

/** Buscador de jugadores (solo los válidos para el Grid; no indica cuáles encajan en la casilla). */
function Picker({
  title,
  busy,
  onPick,
  onClose,
  t,
}: {
  title: string;
  busy: boolean;
  onPick: (p: GridPlayerOption) => void;
  onClose: () => void;
  t: Dictionary;
}) {
  const [q, setQ] = useState("");
  const [results, setResults] = useState<GridPlayerOption[]>([]);
  const [loading, setLoading] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    dialog.current?.showModal();
  }, []);

  useEffect(() => {
    const term = q.trim();
    if (term.length < 2) return;
    const ctrl = new AbortController();
    const id = setTimeout(async () => {
      setLoading(true);
      try {
        setResults(await api<GridPlayerOption[]>(`/api/grid/players?q=${encodeURIComponent(term)}`, { signal: ctrl.signal }));
      } catch {
        /* búsqueda cancelada o fallida: se deja la lista anterior */
      } finally {
        setLoading(false);
      }
    }, 200);
    return () => {
      clearTimeout(id);
      ctrl.abort();
    };
  }, [q]);

  const shown = q.trim().length >= 2 ? results : [];

  return (
    <dialog
      ref={dialog}
      onClose={onClose}
      className="m-auto w-[calc(100%-2rem)] max-w-md bg-transparent p-0 text-text backdrop:bg-black/70 backdrop:backdrop-blur-sm"
    >
      <div className="rounded-2xl border border-line bg-surface p-5">
        <div className="flex items-start justify-between gap-3">
          <p className="font-display text-2xl uppercase leading-tight">{title}</p>
          <button type="button" onClick={() => dialog.current?.close()} aria-label={t.grid.close} className="rounded-lg p-1 text-muted hover:text-text">
            <XIcon className="size-5" />
          </button>
        </div>
        <p className="mt-1 text-sm text-muted">{t.grid.pickTitle}</p>
        <input
          autoFocus
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={t.grid.search}
          aria-label={t.grid.search}
          autoComplete="off"
          spellCheck={false}
          maxLength={40}
          className="mt-4 block w-full rounded-xl border-2 border-line bg-bg px-4 py-3 text-base font-semibold outline-none focus:border-var"
        />
        <ul className="mt-3 max-h-72 space-y-1 overflow-y-auto">
          {shown.map((p) => (
            <li key={p.id}>
              <button
                type="button"
                disabled={busy}
                onClick={() => onPick(p)}
                className="flex w-full flex-col items-start rounded-lg px-3 py-2.5 text-left transition hover:bg-bg disabled:opacity-60"
              >
                <span className="font-semibold">{p.name}</span>
                {p.fullName !== p.name && <span className="text-xs text-muted">{p.fullName}</span>}
              </button>
            </li>
          ))}
        </ul>
        {q.trim().length >= 2 && !loading && shown.length === 0 && <p className="mt-2 text-sm text-muted">{t.grid.noResults}</p>}
        {(loading || busy) && <p className="mt-2 text-sm text-muted">{busy ? t.grid.checking : t.grid.searching}</p>}
      </div>
    </dialog>
  );
}

/** Final: puntos, compartir y respuestas posibles de cada casilla. */
function Finished({
  state,
  filled,
  t,
  lang,
  href,
}: {
  state: GridState;
  filled: number;
  t: Dictionary;
  lang: string;
  href: (p: string) => string;
}) {
  const [copied, setCopied] = useState(false);
  const score = state.play?.score ?? 0;
  const cells = state.play?.cells ?? [];

  const share = async () => {
    const rows = [0, 1, 2].map((r) => [0, 1, 2].map((c) => (cells[r * 3 + c] ? "🟩" : "⬛")).join(""));
    const text = [`CHECK THE VAR · ${fmt(t.grid.number, { n: state.number })}`, ...rows, `${filled}/9 · ${score} ${t.common.pts}`, `${location.origin}${href("/jugar/grid")}`].join("\n");
    try {
      if (typeof navigator.share === "function" && matchMedia("(pointer: coarse)").matches) {
        await navigator.share({ text });
        return;
      }
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      /* cancelado o sin permiso para copiar */
    }
  };

  return (
    <section className="mt-8">
      <div className="rounded-2xl border border-line bg-surface p-6 text-center">
        <p className="text-sm font-bold uppercase tracking-wider text-var">{filled === 9 ? t.grid.perfect : t.grid.finished}</p>
        <p className="mt-2 font-display text-6xl text-var text-glow">{score.toLocaleString(lang === "en" ? "en-GB" : lang === "pt" ? "pt-BR" : "es-ES")}</p>
        <p className="mt-1 text-muted">{fmt(t.grid.result, { c: filled, p: score })}</p>
        <button
          type="button"
          onClick={share}
          className="mt-5 inline-flex items-center gap-2 rounded-xl border-2 border-var bg-ok-bg px-6 py-3.5 font-bold text-var transition hover:bg-var hover:text-bg"
        >
          {copied ? <CheckIcon className="size-5" /> : <ShareIcon className="size-5" />}
          {copied ? t.share.copied : t.share.button}
        </button>
        <p className="mt-4 text-sm text-muted">{t.grid.tomorrow}</p>
        <Link href={href("/jugar")} className="mt-3 inline-block text-sm font-bold text-var hover:underline">
          {t.common.otherGames}
        </Link>
      </div>

      {state.reveal && (
        <>
          <h2 className="mt-10 font-display text-3xl uppercase">{t.grid.answersTitle}</h2>
          <ol className="mt-4 grid gap-2 sm:grid-cols-3">
            {state.reveal.map((r) => {
              const row = criterionText(state.rows[Math.floor(r.cell / 3)]!, t, lang).label;
              const col = criterionText(state.cols[r.cell % 3]!, t, lang).label;
              return (
                <li key={r.cell} className="rounded-xl border border-line bg-surface p-3 text-sm">
                  <p className="font-bold">
                    {row} × {col}
                  </p>
                  <p className="mt-1 text-xs text-muted">{fmt(t.grid.validCount, { n: r.total })}</p>
                  <p className="mt-1 text-xs">
                    <span className="text-muted">{t.grid.examples}</span> {r.examples.join(", ")}
                  </p>
                </li>
              );
            })}
          </ol>
        </>
      )}
    </section>
  );
}
