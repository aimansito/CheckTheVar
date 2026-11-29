"use client";

import { useActionState } from "react";
import type { TranslationRow } from "@/lib/admin";
import { reviewTranslation, type TranslationFormState } from "@/lib/admin-translation-actions";

const field = "mt-1 block w-full rounded-lg border border-line bg-bg px-3 py-2 text-sm outline-none focus:border-var";

/** Una traducción en revisión: original a la izquierda, traducción editable a la derecha. */
export function TranslationReview({ row, lang, readOnly }: { row: TranslationRow; lang: "en" | "pt"; readOnly: boolean }) {
  const [state, action, pending] = useActionState<TranslationFormState, FormData>(reviewTranslation, {});
  if (state.info && !readOnly) {
    return (
      <li className="rounded-2xl border border-var/50 bg-ok-bg/40 px-5 py-3 text-sm font-semibold">
        Pregunta {row.id}: {state.info}
      </li>
    );
  }
  const optionEs = new Map(row.optionsEs.map((o) => [o.option_id, o]));
  const clueEs = new Map(row.cluesEs.map((c) => [c.position, c.clue]));

  return (
    <li className="rounded-2xl border border-line bg-surface p-5">
      <form action={action} className="space-y-4">
        <input type="hidden" name="id" value={row.id} />
        <input type="hidden" name="lang" value={lang} />
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
          <span>
            Pregunta <span className="font-bold text-text">{row.id}</span> · traducida por {row.source}
          </span>
          {row.note && <span className="rounded bg-bg px-2 py-0.5">Nota: {row.note}</span>}
        </div>

        <Pair label="Pregunta" es={row.promptEs}>
          <textarea name="prompt" defaultValue={row.prompt} rows={2} readOnly={readOnly} className={field} />
        </Pair>

        {row.options.length > 0 && (
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-muted">Opciones</p>
            <div className="mt-1 space-y-1.5">
              {row.options.map((o) => {
                const es = optionEs.get(o.option_id);
                return (
                  <div key={o.option_id} className="grid items-center gap-2 sm:grid-cols-2">
                    <p className={`text-sm ${es?.isCorrect ? "font-bold text-var" : "text-muted"}`}>
                      {es?.isCorrect ? "✓ " : ""}
                      {es?.label ?? "—"}
                    </p>
                    <input name={`option_${o.option_id}`} defaultValue={o.label} readOnly={readOnly} className={field} />
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {row.clues.length > 0 && (
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-muted">Pistas</p>
            <div className="mt-1 space-y-1.5">
              {row.clues.map((c) => (
                <div key={c.position} className="grid items-center gap-2 sm:grid-cols-2">
                  <p className="text-sm text-muted">
                    {c.position}. {clueEs.get(c.position) ?? "—"}
                  </p>
                  <input name={`clue_${c.position}`} defaultValue={c.clue} readOnly={readOnly} className={field} />
                </div>
              ))}
            </div>
          </div>
        )}

        {(row.explanation || row.explanationEs) && (
          <Pair label="Dato" es={row.explanationEs}>
            <textarea name="explanation" defaultValue={row.explanation ?? ""} rows={2} readOnly={readOnly} className={field} />
          </Pair>
        )}

        {!readOnly && (
          <>
            <input name="note" placeholder="Nota (opcional, p. ej. por qué la rechazas)" maxLength={500} className={field} />
            {state.error && <p className="rounded-lg border border-ko bg-ko-bg px-3 py-2 text-sm">{state.error}</p>}
            <div className="flex flex-wrap gap-2">
              <button
                name="decision"
                value="approve"
                disabled={pending}
                className="rounded-lg bg-var px-4 py-2 text-sm font-bold text-bg hover:brightness-110 disabled:opacity-60"
              >
                Aprobar y publicar
              </button>
              <button
                name="decision"
                value="reject"
                disabled={pending}
                className="rounded-lg border border-line px-4 py-2 text-sm font-bold hover:border-ko disabled:opacity-60"
              >
                Rechazar
              </button>
            </div>
          </>
        )}
      </form>
    </li>
  );
}

function Pair({ label, es, children }: { label: string; es: string | null; children: React.ReactNode }) {
  return (
    <div className="grid gap-2 sm:grid-cols-2">
      <div>
        <p className="text-xs font-bold uppercase tracking-wider text-muted">{label} · español</p>
        <p className="mt-1 text-sm">{es ?? "—"}</p>
      </div>
      <div>
        <p className="text-xs font-bold uppercase tracking-wider text-muted">Traducción</p>
        {children}
      </div>
    </div>
  );
}
