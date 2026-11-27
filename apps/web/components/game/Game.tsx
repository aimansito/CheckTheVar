"use client";

import Link from "next/link";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import {
  DIFFICULTY_LEVELS,
  MODE_RULES,
  REPORT_REASONS,
  type ReportReason,
  type ClueReveal,
  type ClueRetry,
  type DifficultyLevel,
  type GameModeSlug,
  type GameStart,
  type PublicQuestion,
  type SessionSummary,
  type SummaryAnswer,
  type VarVerdict,
} from "@checkthevar/shared";
import { CheckTheVarButton } from "@/components/brand/CheckTheVarButton";
import { Corners, VarMonitor } from "@/components/brand/Logo";
import { DifficultyPicker } from "@/components/game/DifficultyPicker";
import { modeBySlug, type ModeInfo } from "@/lib/game/modes";

/**
 * Partida de cualquier modo. La UI NO decide aciertos ni calcula puntos: todo viene del servidor.
 * Flujo: (nivel) → start → next → (elegir o escribir) → CHECK THE VAR → revisión → veredicto → … → resumen.
 */

type Phase =
  | { kind: "setup" }
  | { kind: "loading"; text?: string }
  | { kind: "question"; q: PublicQuestion; startedAt: number; miss?: string }
  | { kind: "reviewing"; q: PublicQuestion; choice: string | null; startedAt: number }
  | { kind: "verdict"; q: PublicQuestion; v: VarVerdict }
  | { kind: "summary"; s: SessionSummary }
  | { kind: "error"; message: string };

const REVIEW_MS = 1400;

const ERRORS: Record<string, string> = {
  no_questions: "El VAR no tiene preguntas preparadas para este modo. Vuelve en un rato.",
  session_not_found: "No encontramos tu partida. Recarga la página.",
  session_closed: "Esta partida ya está cerrada.",
  account_required: "Este modo necesita una cuenta gratis.",
  rate_limited: "Demasiadas jugadas seguidas. Espera un momento.",
  matchday_closed: "Esta jornada ya está cerrada. Mira la clasificación de tu liga.",
  not_member: "No eres miembro de esta liga.",
  daily_limit: "Ya has jugado las 2 partidas de hoy a este juego. Cuenta tu mejor puntuación. ¡Vuelve mañana!",
  server_error: "El VAR se ha caído. Prueba de nuevo en unos segundos.",
};

async function api<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) },
    cache: "no-store",
  });
  const body = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) throw new Error(body.error ?? "server_error");
  return body;
}

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const levelName = (d: string | null | undefined) =>
  d && d in DIFFICULTY_LEVELS ? DIFFICULTY_LEVELS[d as DifficultyLevel].name : null;

export function Game({
  mode,
  defaultDifficulty = "aficionado",
  matchdayId,
  leagueId,
}: {
  mode: GameModeSlug;
  defaultDifficulty?: DifficultyLevel;
  matchdayId?: number;
  leagueId?: number;
}) {
  const info = modeBySlug(mode);
  const needsSetup = mode !== "daily" && mode !== "league";
  const [phase, setPhase] = useState<Phase>(needsSetup ? { kind: "setup" } : { kind: "loading" });
  const [difficulty, setDifficulty] = useState<DifficultyLevel>(defaultDifficulty);
  const [session, setSession] = useState<GameStart | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [text, setText] = useState("");
  const [score, setScore] = useState(0);
  const [endsAt, setEndsAt] = useState<number | null>(null);
  /** Contrarreloj: el reloj total llegó a cero. La jugada en curso se termina y se enseña. */
  const [timeUp, setTimeUp] = useState(false);
  const submitting = useRef(false);
  const [round, setRound] = useState(needsSetup ? 0 : 1); // 0 = esperando a elegir nivel

  const fail = (err: unknown) => {
    const code = err instanceof Error ? err.message : "server_error";
    setPhase({ kind: "error", message: ERRORS[code] ?? ERRORS.server_error! });
  };

  const loadSummary = async (sessionId: string) => {
    const s = await api<SessionSummary>(`/api/game/${sessionId}/summary`);
    setPhase({ kind: "summary", s });
  };

  const loadNext = async (sessionId: string) => {
    const next = await api<PublicQuestion | { done: true }>(`/api/game/${sessionId}/next`);
    if ("done" in next) {
      await loadSummary(sessionId);
      return;
    }
    setSelected(null);
    setText("");
    submitting.current = false;
    setScore(next.sessionScore);
    if (next.endsInMs != null) setEndsAt(Date.now() + next.endsInMs);
    // El reloj sigue donde lo dejó el servidor (recargar no da tiempo extra).
    setPhase({ kind: "question", q: next, startedAt: Date.now() - next.elapsedMs });
  };

  const startGame = useEffectEvent(async (isCancelled: () => boolean) => {
    try {
      const start = await api<GameStart>("/api/game/start", {
        method: "POST",
        body: JSON.stringify({ mode, ...(needsSetup ? { difficulty } : {}), ...(matchdayId ? { matchdayId } : {}) }),
      });
      if (isCancelled()) return;
      setSession(start);
      setScore(start.score);
      if (start.endsInMs != null) setEndsAt(Date.now() + start.endsInMs);
      if (start.status !== "started") await loadSummary(start.sessionId);
      else await loadNext(start.sessionId);
    } catch (err) {
      if (!isCancelled()) fail(err);
    }
  });
  useEffect(() => {
    if (round === 0) return;
    let cancelled = false;
    // Todo el estado se actualiza tras la respuesta del servidor, nunca de forma síncrona.
    queueMicrotask(() => startGame(() => cancelled));
    return () => {
      cancelled = true;
    };
  }, [mode, round]);

  const begin = () => {
    setTimeUp(false);
    setEndsAt(null);
    setPhase({ kind: "loading" });
    setRound((r) => r + 1);
  };

  const check = async (answer: { optionId?: string; text?: string; timeout?: true }) => {
    if (phase.kind !== "question" || !session || submitting.current) return;
    submitting.current = true;
    const q = phase.q;
    const startedAt = phase.startedAt;
    setPhase({ kind: "reviewing", q, choice: answer.optionId ?? answer.text ?? null, startedAt });
    try {
      const [v] = await Promise.all([
        api<VarVerdict | ClueRetry>(`/api/game/${session.sessionId}/answer`, {
          method: "POST",
          body: JSON.stringify({ position: q.position, ...answer }),
        }),
        wait(REVIEW_MS),
      ]);
      if ("retry" in v) {
        // No es ese jugador: nueva pista y se sigue intentando (el reloj no se reinicia).
        setText("");
        submitting.current = false;
        setPhase({
          kind: "question",
          q: { ...q, clues: v.clues, cluesUsed: v.cluesUsed, cluesTotal: v.cluesTotal },
          startedAt,
          miss: v.answerText ?? answer.text,
        });
        return;
      }
      setScore(v.sessionScore);
      setPhase({ kind: "verdict", q, v });
    } catch (err) {
      fail(err);
    }
  };

  const askClue = async () => {
    if (phase.kind !== "question" || !session) return;
    try {
      const r = await api<ClueReveal>(`/api/game/${session.sessionId}/clue`, {
        method: "POST",
        body: JSON.stringify({ position: phase.q.position }),
      });
      setPhase({ ...phase, miss: undefined, q: { ...phase.q, clues: r.clues, cluesUsed: r.cluesUsed, cluesTotal: r.cluesTotal } });
    } catch (err) {
      fail(err);
    }
  };

  const abandon = async () => {
    if (!session || !confirm("¿Abandonar la partida? Contará con los puntos que llevas.")) return;
    setPhase({ kind: "loading", text: "Cerrando la partida…" });
    try {
      const s = await api<SessionSummary>(`/api/game/${session.sessionId}/abandon`, { method: "POST" });
      setPhase({ kind: "summary", s });
    } catch (err) {
      fail(err);
    }
  };

  const goNext = async () => {
    if (!session || phase.kind !== "verdict") return;
    const v = phase.v;
    setPhase({ kind: "loading" });
    try {
      // Con el tiempo agotado, /next ya devuelve "done" y lleva al resumen.
      if (v.isLast) await loadSummary(session.sessionId);
      else await loadNext(session.sessionId);
    } catch (err) {
      fail(err);
    }
  };

  // Fin del reloj total. Nunca corta una jugada: si estaba respondiendo se cierra como
  // "tiempo agotado" (y se ve la correcta); si ya pulsó CHECK THE VAR, se espera al veredicto.
  const onTimeUp = () => {
    setTimeUp(true);
    if (phase.kind === "question") void check({ timeout: true });
  };

  if (phase.kind === "setup")
    return <Setup modeName={info.name} howTo={info.howTo} playsPerDay={MODE_RULES[mode].playsPerDay} difficulty={difficulty} onDifficulty={setDifficulty} onStart={begin} />;
  if (phase.kind === "loading") return <Centered>{phase.text ?? `Preparando ${info.name.toLowerCase()}…`}</Centered>;
  if (phase.kind === "error")
    return (
      <Centered>
        <p>{phase.message}</p>
        <div className="mt-4 flex gap-3">
          <button onClick={() => location.reload()} className="rounded-xl border border-line px-5 py-3 font-bold">
            Reintentar
          </button>
          <Link href={leagueId ? `/ligas/${leagueId}` : "/jugar"} className="rounded-xl border border-line px-5 py-3 font-bold">
            {leagueId ? "Volver a la liga" : "Otros juegos"}
          </Link>
        </div>
      </Centered>
    );
  if (phase.kind === "summary")
    return (
      <Summary
        s={phase.s}
        onAgain={needsSetup ? begin : undefined}
        onChangeLevel={needsSetup ? () => setPhase({ kind: "setup" }) : undefined}
      />
    );

  const q = phase.q;
  const isText = q.format === "free_text";
  return (
    <div className="mx-auto w-full max-w-xl px-4 py-6">
      <ScoreBar
        q={q}
        score={score}
        modeName={info.name}
        level={levelName(q.difficulty)}
        endsAt={endsAt}
        onTimeUp={onTimeUp}
      />

      <div className="mt-5 rounded-2xl border border-line bg-surface p-5">
        <p className="text-xs font-bold uppercase tracking-wider text-var">
          {q.category} · {isText ? "respuesta escrita" : "elige una"}
        </p>
        <h1 className="mt-2 text-xl font-bold leading-snug sm:text-2xl">{q.prompt}</h1>
      </div>

      {phase.kind === "question" && (
        <Timer key={`timer-${q.position}`} startedAt={phase.startedAt} limitMs={q.timeLimitMs} onTimeout={() => check({ timeout: true })} />
      )}

      {isText ? (
        <Clues q={q} phase={phase} text={text} onText={setText} onClue={askClue} onSubmit={() => text.trim() && check({ text: text.trim() })} />
      ) : (
        <ul className="mt-4 space-y-3">
          {q.options.map((o) => {
            const v = phase.kind === "verdict" ? phase.v : null;
            const chosen = phase.kind === "question" ? selected === o.id : phase.kind === "reviewing" ? phase.choice === o.id : v?.choice === o.id;
            const isRight = v && v.correctOptionId === o.id;
            const isWrongPick = v && chosen && !v.isCorrect;
            return (
              <li key={o.id}>
                <button
                  type="button"
                  disabled={phase.kind !== "question"}
                  onClick={() => setSelected(o.id)}
                  className={`flex min-h-14 w-full items-center gap-4 rounded-xl border-2 px-4 py-3 text-left font-semibold transition ${
                    isRight
                      ? "border-var bg-ok-bg"
                      : isWrongPick
                        ? "border-ko bg-ko-bg"
                        : chosen
                          ? "border-text bg-bezel"
                          : "border-line bg-surface enabled:hover:border-muted"
                  } ${v && !isRight && !isWrongPick ? "opacity-50" : ""}`}
                >
                  <span
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg font-display text-lg ${
                      isRight ? "bg-var text-bg" : "bg-bezel text-var"
                    }`}
                  >
                    {o.id}
                  </span>
                  {o.label}
                </button>
              </li>
            );
          })}
        </ul>
      )}

      <div className="mt-6 flex justify-center">
        {phase.kind === "question" && (
          <CheckTheVarButton
            disabled={isText ? !text.trim() : !selected}
            onClick={() => (isText ? text.trim() && check({ text: text.trim() }) : selected && check({ optionId: selected }))}
          />
        )}
        {phase.kind === "verdict" && (
          <Verdict
            v={phase.v}
            last={phase.v.isLast || timeUp}
            timeUp={timeUp}
            onNext={goNext}
            report={session ? <ReportQuestion sessionId={session.sessionId} position={q.position} /> : null}
          />
        )}
      </div>

      {needsSetup && phase.kind === "question" && (
        <p className="mt-8 text-center">
          <button type="button" onClick={abandon} className="text-xs font-semibold text-muted underline-offset-2 hover:text-ko hover:underline">
            Abandonar la partida
          </button>
        </p>
      )}

      {phase.kind === "reviewing" && <ReviewOverlay />}
    </div>
  );
}

function Centered({ children }: { children: React.ReactNode }) {
  return <div className="mx-auto flex min-h-[50vh] max-w-md flex-col items-center justify-center px-4 text-center text-muted">{children}</div>;
}

/** Antes de empezar: reglas del modo y nivel. */
function Setup({
  modeName,
  howTo,
  playsPerDay,
  difficulty,
  onDifficulty,
  onStart,
}: {
  modeName: string;
  howTo: string;
  playsPerDay: number | null;
  difficulty: DifficultyLevel;
  onDifficulty: (d: DifficultyLevel) => void;
  onStart: () => void;
}) {
  return (
    <div className="mx-auto w-full max-w-xl px-4 py-8">
      <div className="scanlines relative overflow-hidden rounded-2xl border border-line bg-screen px-6 py-6 text-center">
        <Corners />
        <h1 className="relative font-display text-4xl uppercase leading-none">{modeName}</h1>
        <p className="relative mt-2 text-sm text-muted">{howTo}</p>
        {playsPerDay && (
          <p className="relative mt-3 text-xs font-bold uppercase tracking-wider text-var">
            {playsPerDay} partidas al día · cuenta la mejor
          </p>
        )}
      </div>
      <p className="mt-6 text-sm font-bold uppercase tracking-wider text-var">Elige tu nivel</p>
      <p className="mt-1 text-sm text-muted">Cuanto más alto, más difíciles las preguntas y más puntos por acierto.</p>
      <div className="mt-4">
        <DifficultyPicker value={difficulty} onChange={onDifficulty} />
      </div>
      <button type="button" onClick={onStart} className="mt-6 w-full rounded-xl bg-var py-3.5 font-bold text-bg transition hover:brightness-110">
        Empezar
      </button>
    </div>
  );
}

function ScoreBar({
  q,
  score,
  modeName,
  level,
  endsAt,
  onTimeUp,
}: {
  q: PublicQuestion;
  score: number;
  modeName: string;
  level: string | null;
  endsAt: number | null;
  onTimeUp: () => void;
}) {
  return (
    <div>
      <div className="flex items-center justify-between gap-3 text-sm font-semibold">
        <span className="min-w-0 text-muted">
          <span className="text-[11px] uppercase tracking-[0.2em]">{modeName}</span>
          {level && <span className="text-[11px] uppercase tracking-[0.2em]"> · {level}</span>}
          <span className="mx-2 text-line">|</span>
          {q.total ? (
            <>
              Pregunta <span className="text-text">{q.position}</span>/{q.total}
            </>
          ) : (
            <>
              Pregunta <span className="text-text">{q.position}</span>
              <span className="ml-2 text-xs">· {q.confirmedCount} seguidas</span>
            </>
          )}
        </span>
        <span className="shrink-0 whitespace-nowrap font-display text-xl text-var">{score.toLocaleString("es-ES")} pts</span>
      </div>
      {q.total ? (
        <div className="mt-2 flex gap-1" aria-hidden>
          {Array.from({ length: q.total }).map((_, i) => (
            <span key={i} className={`h-1.5 flex-1 rounded-full ${i < q.position - 1 ? "bg-var" : i === q.position - 1 ? "bg-text" : "bg-line"}`} />
          ))}
        </div>
      ) : endsAt ? (
        <GlobalClock endsAt={endsAt} onTimeUp={onTimeUp} />
      ) : null}
    </div>
  );
}

/** Contrarreloj: tiempo total de la partida. Lo decide el servidor; esto es solo visual. */
function GlobalClock({ endsAt, onTimeUp }: { endsAt: number; onTimeUp: () => void }) {
  const [now, setNow] = useState(() => Date.now());
  const fired = useRef(false);
  const cb = useRef(onTimeUp);
  useEffect(() => {
    cb.current = onTimeUp;
  }, [onTimeUp]);
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 200);
    return () => clearInterval(id);
  }, []);
  const left = Math.max(0, endsAt - now);
  useEffect(() => {
    if (left === 0 && !fired.current) {
      fired.current = true;
      cb.current();
    }
  }, [left]);
  const s = Math.ceil(left / 1000);
  return (
    <p className={`mt-2 text-sm font-bold tabular-nums ${s <= 10 ? "text-ko" : "text-muted"}`} role="timer">
      Quedan {String(Math.floor(s / 60)).padStart(2, "0")}:{String(s % 60).padStart(2, "0")} de partida
    </p>
  );
}

/** Cuenta atrás visual de la pregunta. El tiempo real lo mide el servidor. */
function Timer({ startedAt, limitMs, onTimeout }: { startedAt: number; limitMs: number; onTimeout: () => void }) {
  const [now, setNow] = useState(() => Date.now());
  const fired = useRef(false);
  const timeoutRef = useRef(onTimeout);
  useEffect(() => {
    timeoutRef.current = onTimeout;
  }, [onTimeout]);
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 100);
    return () => clearInterval(id);
  }, []);

  const left = Math.max(0, limitMs - (now - startedAt));
  useEffect(() => {
    if (left === 0 && !fired.current) {
      fired.current = true;
      timeoutRef.current();
    }
  }, [left]);

  const pct = (left / limitMs) * 100;
  const color = pct > 40 ? "bg-var" : pct > 20 ? "bg-[#f5c542]" : "bg-ko";
  return (
    <div className="mt-4 flex items-center gap-3" role="timer" aria-label={`Quedan ${Math.ceil(left / 1000)} segundos`}>
      <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-bezel">
        <div className={`h-full rounded-full ${color} transition-[width] duration-100 ease-linear`} style={{ width: `${pct}%` }} />
      </div>
      <span className="w-10 text-right font-display text-xl tabular-nums">{Math.ceil(left / 1000)}</span>
    </div>
  );
}

function Clues({
  q,
  phase,
  text,
  onText,
  onClue,
  onSubmit,
}: {
  q: PublicQuestion;
  phase: Phase;
  text: string;
  onText: (t: string) => void;
  onClue: () => void;
  onSubmit: () => void;
}) {
  const v = phase.kind === "verdict" ? phase.v : null;
  const clues = q.clues ?? [];
  const used = q.cluesUsed ?? clues.length;
  const total = q.cluesTotal ?? clues.length;
  const inputRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (phase.kind === "question") inputRef.current?.focus();
  }, [phase.kind, q.position]);
  return (
    <div className="mt-4">
      <ol className="space-y-2">
        {clues.map((c, i) => (
          <li key={i} className="flex animate-pop gap-3 rounded-xl border border-line bg-surface px-4 py-3 text-sm font-semibold">
            <span className="text-xs text-var">{String(i + 1).padStart(2, "0")}</span>
            {c}
          </li>
        ))}
      </ol>
      {phase.kind === "question" && phase.miss && (
        <p role="status" className="mt-3 animate-pop rounded-xl border border-ko bg-ko-bg px-4 py-3 text-sm font-semibold">
          No es «{phase.miss}». Te destapamos otra pista: sigue intentándolo.
        </p>
      )}
      <div className="mt-3 flex items-center justify-between text-xs text-muted">
        <span>
          Pista {used} de {total}
        </span>
        {phase.kind === "question" && used < total && (
          <button type="button" onClick={onClue} className="rounded-lg border border-line px-3 py-1.5 font-bold text-text hover:border-var">
            Pedir otra pista (menos bonus)
          </button>
        )}
      </div>
      <form
        className="mt-4"
        onSubmit={(e) => {
          e.preventDefault();
          onSubmit();
        }}
      >
        <input
          ref={inputRef}
          value={v ? (v.choice ?? "") : text}
          onChange={(e) => onText(e.target.value)}
          disabled={phase.kind !== "question"}
          maxLength={80}
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          placeholder="Nombre del jugador"
          aria-label="Nombre del jugador"
          className={`block w-full rounded-xl border-2 bg-bg px-4 py-3.5 text-lg font-bold outline-none transition focus:border-var ${
            v ? (v.isCorrect ? "border-var bg-ok-bg" : "border-ko bg-ko-bg") : "border-line"
          }`}
        />
      </form>
    </div>
  );
}

function ReviewOverlay() {
  return (
    <div className="scanlines fixed inset-0 z-50 flex flex-col items-center justify-center gap-8 bg-screen/95" role="status">
      <span aria-hidden className="pointer-events-none absolute left-6 top-6 h-16 w-16 border-l-4 border-t-4 border-var" />
      <span aria-hidden className="pointer-events-none absolute right-6 top-6 h-16 w-16 border-r-4 border-t-4 border-var" />
      <span aria-hidden className="pointer-events-none absolute bottom-6 left-6 h-16 w-16 border-b-4 border-l-4 border-var" />
      <span aria-hidden className="pointer-events-none absolute bottom-6 right-6 h-16 w-16 border-b-4 border-r-4 border-var" />
      <div className="pointer-events-none absolute inset-x-0 top-0 h-1/3 animate-scan bg-gradient-to-b from-transparent via-var/10 to-transparent" />
      <VarMonitor className="h-28 w-44">
        <span className="font-display text-6xl text-var text-glow">VAR</span>
      </VarMonitor>
      <p className="font-display text-4xl uppercase text-var text-glow">
        Revisando la jugada<span className="animate-blink">…</span>
      </p>
    </div>
  );
}

function Verdict({
  v,
  last,
  timeUp,
  onNext,
  report,
}: {
  v: VarVerdict;
  last: boolean;
  timeUp: boolean;
  onNext: () => void;
  report: React.ReactNode;
}) {
  return (
    <div className="w-full animate-pop">
      {v.isCorrect ? (
        <div className="rounded-2xl bg-var p-5 text-center text-bg">
          <p className="font-display text-4xl uppercase sm:text-5xl">Gol confirmado</p>
          <p className="mt-1 text-lg font-extrabold">+{v.points} puntos</p>
          {v.isHatTrick && (
            <p className="mt-2 inline-block rounded-md bg-bg px-3 py-1 text-sm font-extrabold text-var">Hat-trick · racha de {v.streak}</p>
          )}
        </div>
      ) : (
        <div className="rounded-2xl border-2 border-ko bg-ko-bg p-5 text-center">
          <p className="font-display text-4xl uppercase text-ko sm:text-5xl">Gol anulado</p>
          <p className="mt-1 font-semibold">
            {v.timedOut ? "Se acabó el tiempo." : "Anulado por poco."} Era <span className="text-var">{v.correctLabel}</span>.
          </p>
        </div>
      )}
      {last && (
        <p className="mt-3 text-center font-display text-2xl uppercase text-ko" role="status">
          {timeUp ? "¡Tiempo! Fin de la partida" : "Fin de la partida"}
        </p>
      )}
      {v.explanation && (
        <p className="mt-3 rounded-xl border border-line border-l-4 border-l-var bg-surface p-4 text-sm text-muted">
          <span className="font-bold text-text">Dato: </span>
          {v.explanation}
        </p>
      )}
      <button type="button" onClick={onNext} autoFocus className="mt-4 w-full rounded-xl bg-text py-3.5 font-bold text-bg hover:brightness-90">
        {last ? "Ver el resumen de la partida" : "Siguiente pregunta"}
      </button>
      <div className="mt-3 text-center">{report}</div>
    </div>
  );
}

function Summary({ s, onAgain, onChangeLevel }: { s: SessionSummary; onAgain?: () => void; onChangeLevel?: () => void }) {
  const isGuest = s.pendingPoints !== null;
  const info = modeBySlug(s.mode);
  const level = levelName(s.difficulty);
  return (
    <div className="mx-auto w-full max-w-xl px-4 py-10 text-center">
      <p className="text-sm font-bold uppercase tracking-wider text-var">
        {s.mode === "daily" ? "Reto de hoy completado" : `${info.name}${level ? ` · ${level}` : ""} · partida terminada`}
      </p>
      <p className="mt-3 font-display text-7xl text-var text-glow">{s.score.toLocaleString("es-ES")}</p>
      <p className="font-display text-2xl uppercase">puntos</p>
      <p className="mt-4 text-muted">
        {s.correctCount} de {s.total ?? s.answered} goles confirmados
        {s.status === "abandoned" ? " (partida abandonada)" : ""}
      </p>
      {s.isBest && !isGuest && (
        <p className="mt-3 inline-block rounded-md bg-var px-3 py-1 text-sm font-extrabold uppercase text-bg">Tu mejor marca en este modo</p>
      )}
      {!s.isBest && s.bestScore != null && s.mode !== "league" && (
        <p className="mt-3 text-sm text-muted">Tu mejor marca: {s.bestScore.toLocaleString("es-ES")} pts</p>
      )}

      {s.dailyRank && (
        <Link
          href="/ranking"
          className="mx-auto mt-5 block max-w-sm rounded-2xl border border-line bg-surface px-5 py-4 transition hover:border-var"
        >
          <span className="block font-display text-2xl uppercase">
            Eres el <span className="text-var">{s.dailyRank.position.toLocaleString("es-ES")}</span> de {s.dailyRank.total.toLocaleString("es-ES")} hoy
          </span>
          <span className="text-sm font-bold text-var">Ver el ranking →</span>
        </Link>
      )}

      <ShareResult s={s} info={info} />

      {isGuest ? (
        <div className="scanlines relative mt-8 overflow-hidden rounded-2xl border border-line bg-screen p-6">
          <Corners />
          <p className="relative font-display text-3xl uppercase">Regístrate y guarda estos puntos</p>
          <p className="relative mt-2 text-sm text-muted">
            Tienes {(s.pendingPoints ?? 0).toLocaleString("es-ES")} puntos pendientes. Con una cuenta gratis se suman a tu perfil y desbloqueas todos los juegos,
            rachas y ligas.
          </p>
          <Link href="/registro" className="relative mt-5 inline-block rounded-xl bg-var px-6 py-3.5 font-bold text-bg">
            Crear cuenta gratis
          </Link>
        </div>
      ) : s.mode === "daily" ? (
        <div className="mt-8 rounded-2xl border border-line bg-surface p-6">
          <p className="font-display text-3xl uppercase">
            Racha: <span className="text-var">{s.streak ?? 0} {s.streak === 1 ? "día" : "días"}</span>
          </p>
          <p className="mt-2 text-sm text-muted">Mañana hay reto nuevo. No pierdas la racha.</p>
        </div>
      ) : null}

      <div className="mt-6 flex flex-wrap justify-center gap-3">
        {s.leagueId && (
          <Link href={`/ligas/${s.leagueId}`} className="rounded-xl bg-var px-6 py-3.5 font-bold text-bg hover:brightness-110">
            Ver la clasificación
          </Link>
        )}
        {onAgain && (
          <button type="button" onClick={onAgain} className="rounded-xl bg-var px-6 py-3.5 font-bold text-bg hover:brightness-110">
            Jugar otra vez
          </button>
        )}
        {onChangeLevel && (
          <button type="button" onClick={onChangeLevel} className="rounded-xl border border-line bg-surface px-6 py-3.5 font-bold hover:border-var">
            Cambiar nivel
          </button>
        )}
        <Link href="/jugar" className="rounded-xl border border-line bg-surface px-6 py-3.5 font-bold hover:border-var">
          Otros juegos
        </Link>
      </div>

      {s.answers?.length ? <AnswersReview answers={s.answers} sessionId={s.sessionId} /> : null}
    </div>
  );
}

/** Repaso de la partida: cada pregunta respondida con tu respuesta y la correcta. */
function AnswersReview({ answers, sessionId }: { answers: SummaryAnswer[]; sessionId: string }) {
  return (
    <section className="mt-10 text-left">
      <h2 className="font-display text-3xl uppercase">Resumen de la partida</h2>
      <ol className="mt-4 space-y-2">
        {answers.map((a) => (
          <li
            key={a.position}
            className={`rounded-xl border border-l-4 bg-surface px-4 py-3 ${a.isCorrect ? "border-line border-l-var" : "border-line border-l-ko"}`}
          >
            <div className="flex items-start justify-between gap-3">
              <p className="text-sm font-semibold leading-snug">
                <span className="mr-1.5 text-muted">{a.position}.</span>
                {a.prompt ?? "Pregunta"}
              </p>
              <span className={`shrink-0 font-display text-lg leading-none ${a.isCorrect ? "text-var" : "text-ko"}`}>
                {a.isCorrect ? `+${a.points}` : "0"}
              </span>
            </div>
            <p className="mt-1.5 text-sm">
              {a.isCorrect ? (
                <>
                  <span className="font-bold text-var">Gol confirmado:</span> {a.correctAnswer}
                </>
              ) : (
                <>
                  <span className="font-bold text-ko">{a.timedOut ? "Sin responder (tiempo)" : "Gol anulado"}</span>
                  {!a.timedOut && a.yourAnswer && <span className="text-muted"> · dijiste {a.yourAnswer}</span>}
                  <span className="text-muted"> · era </span>
                  <span className="font-bold text-text">{a.correctAnswer}</span>
                </>
              )}
            </p>
            <div className="mt-1">
              <ReportQuestion sessionId={sessionId} position={a.position} compact />
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}

/* ───────── Compartir resultado ───────── */

const MAX_SQUARES = 30;

/** Texto estilo Wordle: sin spoilers, solo aciertos/fallos, puntos y enlace. */
function shareText(s: SessionSummary, info: ModeInfo, origin: string): string {
  const squares = (s.answers ?? []).map((a) => (a.isCorrect ? "🟩" : "🟥"));
  const grid = squares.length > MAX_SQUARES ? `${squares.slice(0, MAX_SQUARES).join("")}…` : squares.join("");
  const title = s.mode === "daily" && s.challengeNumber ? `CHECK THE VAR · Reto #${s.challengeNumber}` : `CHECK THE VAR · ${info.name}`;
  const total = s.total ?? s.answered;
  const rank = s.dailyRank ? ` · ${s.dailyRank.position}.º de ${s.dailyRank.total}` : "";
  return [title, grid, `⚽ ${s.correctCount}/${total} · ${s.score.toLocaleString("es-ES")} pts${rank}`, `${origin}/jugar/${info.path}`]
    .filter(Boolean)
    .join("\n");
}

function ShareResult({ s, info }: { s: SessionSummary; info: ModeInfo }) {
  const [state, setState] = useState<"idle" | "copied" | "error">("idle");
  if (s.mode === "league" || !s.answers?.length) return null;

  const share = async () => {
    const text = shareText(s, info, location.origin);
    try {
      // En el móvil abre el menú de compartir (WhatsApp, X…); en el ordenador, copia.
      if (typeof navigator.share === "function" && matchMedia("(pointer: coarse)").matches) {
        await navigator.share({ text });
        return;
      }
      await navigator.clipboard.writeText(text);
      setState("copied");
      setTimeout(() => setState("idle"), 2500);
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") return; // cerró el menú de compartir
      setState("error");
    }
  };

  return (
    <div className="mt-6">
      <button
        type="button"
        onClick={share}
        className="inline-flex items-center gap-2 rounded-xl border-2 border-var bg-ok-bg px-6 py-3.5 font-bold text-var transition hover:bg-var hover:text-bg"
      >
        <span aria-hidden>↗</span> {state === "copied" ? "¡Copiado! Pégalo en WhatsApp o X" : "Compartir resultado"}
      </button>
      {state === "error" && <p className="mt-2 text-sm text-ko">No se pudo copiar. Prueba de nuevo.</p>}
      <span className="sr-only" role="status">
        {state === "copied" ? "Resultado copiado" : ""}
      </span>
    </div>
  );
}

/* ───────── Reportar pregunta ───────── */

function ReportQuestion({ sessionId, position, compact = false }: { sessionId: string; position: number; compact?: boolean }) {
  const [state, setState] = useState<"closed" | "open" | "sending" | "done" | "error">("closed");
  const [reason, setReason] = useState<ReportReason>("wrong_answer");
  const [comment, setComment] = useState("");

  if (state === "done") return <p className="text-xs font-semibold text-var">Gracias. El VAR revisará esta pregunta.</p>;
  if (state === "closed")
    return (
      <button
        type="button"
        onClick={() => setState("open")}
        className={`font-semibold text-muted underline-offset-2 hover:text-text hover:underline ${compact ? "text-xs" : "text-sm"}`}
      >
        ⚑ Reportar pregunta
      </button>
    );

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    setState("sending");
    try {
      await api(`/api/game/${sessionId}/report`, {
        method: "POST",
        body: JSON.stringify({ position, reason, ...(comment.trim() ? { comment: comment.trim() } : {}) }),
      });
      setState("done");
    } catch {
      setState("error");
    }
  };

  return (
    <form onSubmit={send} className="mt-2 rounded-xl border border-line bg-bg p-4 text-left">
      <fieldset>
        <legend className="mb-2 text-sm font-bold">¿Qué le pasa a esta pregunta?</legend>
        <div className="grid gap-1.5">
          {(Object.keys(REPORT_REASONS) as ReportReason[]).map((r) => (
            <label key={r} className="flex items-center gap-2 text-sm">
              <input type="radio" name={`reason-${position}`} value={r} checked={reason === r} onChange={() => setReason(r)} className="accent-var" />
              {REPORT_REASONS[r]}
            </label>
          ))}
        </div>
      </fieldset>
      <textarea
        value={comment}
        onChange={(e) => setComment(e.target.value)}
        maxLength={300}
        rows={2}
        placeholder="Cuéntanos más (opcional): ¿cuál es el dato correcto?"
        aria-label="Comentario opcional"
        className="mt-3 block w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm outline-none focus:border-var"
      />
      {state === "error" && <p className="mt-2 text-sm text-ko">No se pudo enviar. Prueba de nuevo.</p>}
      <div className="mt-3 flex gap-2">
        <button type="submit" disabled={state === "sending"} className="rounded-lg bg-text px-4 py-2 text-sm font-bold text-bg disabled:opacity-60">
          {state === "sending" ? "Enviando…" : "Enviar reporte"}
        </button>
        <button type="button" onClick={() => setState("closed")} className="rounded-lg border border-line px-4 py-2 text-sm font-bold">
          Cancelar
        </button>
      </div>
    </form>
  );
}
