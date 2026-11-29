import Link from "next/link";
import { Suspense } from "react";
import { TranslationReview } from "@/components/admin/TranslationReview";
import { Empty, Pager } from "@/components/admin/ui";
import { TRANSLATION_PAGE_SIZE, listTranslations, requireAdmin } from "@/lib/admin";
import { approveTranslations } from "@/lib/admin-translation-actions";

export const metadata = { title: "Traducciones" };

const LANGS = { en: "Inglés", pt: "Portugués" } as const;
const STATUSES = { pending: "Por revisar", approved: "Aprobadas", rejected: "Rechazadas" } as const;
type Lang = keyof typeof LANGS;
type Status = keyof typeof STATUSES;

export default function TranslationsPage({ searchParams }: PageProps<"/admin/traducciones">) {
  return (
    <>
      <p className="text-sm font-semibold uppercase tracking-wider text-var">Panel de administración</p>
      <h1 className="font-display text-5xl uppercase">Traducciones</h1>
      <p className="mt-2 max-w-2xl text-sm text-muted">
        Las preguntas traducidas no salen en el juego hasta que las apruebas. Mientras tanto, en inglés y portugués se muestran en
        español. Corrige el texto si hace falta antes de aprobar.
      </p>
      <Suspense fallback={<p className="mt-6 text-muted">Cargando traducciones…</p>}>
        <Translations searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function Translations({ searchParams }: { searchParams: PageProps<"/admin/traducciones">["searchParams"] }) {
  await requireAdmin();
  const sp = await searchParams;
  const lang: Lang = sp.idioma === "pt" ? "pt" : "en";
  const status: Status = sp.estado === "approved" || sp.estado === "rejected" ? sp.estado : "pending";
  const page = Math.min(500, Math.max(1, Number(sp.pagina) || 1));
  const list = await listTranslations(lang, status, page);

  const href = (l: Lang, s: Status, p = 1) => {
    const params = new URLSearchParams({ idioma: l, estado: s });
    if (p > 1) params.set("pagina", String(p));
    return `/admin/traducciones?${params}`;
  };
  const chip = (active: boolean) =>
    `rounded-lg px-3 py-2 text-sm font-bold transition ${active ? "bg-var text-bg" : "border border-line bg-surface text-muted hover:text-text"}`;

  return (
    <>
      <div className="mt-6 flex flex-wrap gap-2">
        {(Object.keys(LANGS) as Lang[]).map((l) => (
          <Link key={l} href={href(l, status)} className={chip(l === lang)}>
            {LANGS[l]}
          </Link>
        ))}
        <span className="mx-2 w-px bg-line" aria-hidden />
        {(Object.keys(STATUSES) as Status[]).map((s) => (
          <Link key={s} href={href(lang, s)} className={chip(s === status)}>
            {STATUSES[s]} ({(list.counts[s] ?? 0).toLocaleString("es-ES")})
          </Link>
        ))}
      </div>
      <p className="mt-3 text-sm text-muted">
        {list.untranslated.toLocaleString("es-ES")} preguntas publicadas aún sin traducción a {LANGS[lang].toLowerCase()}. Se traducen con{" "}
        <code className="rounded bg-bg px-1.5 py-0.5">pnpm traducciones:exportar --idioma={lang}</code> y{" "}
        <code className="rounded bg-bg px-1.5 py-0.5">pnpm traducciones:importar --idioma={lang} archivo.json</code>.
      </p>

      {status === "pending" && list.rows.length > 1 && (
        <form action={approveTranslations} className="mt-5">
          <input type="hidden" name="lang" value={lang} />
          <input type="hidden" name="ids" value={list.rows.map((r) => r.id).join(",")} />
          <button className="rounded-lg border border-var px-4 py-2 text-sm font-bold text-var hover:bg-var hover:text-bg">
            Aprobar sin cambios las {list.rows.length} de esta página
          </button>
        </form>
      )}

      {list.rows.length ? (
        <ul className="mt-5 space-y-4">
          {list.rows.map((r) => (
            <TranslationReview key={`${lang}-${r.id}`} row={r} lang={lang} readOnly={status !== "pending"} />
          ))}
        </ul>
      ) : (
        <Empty>{status === "pending" ? "No hay traducciones pendientes de revisar." : "Nada por aquí."}</Empty>
      )}

      <Pager page={page} total={list.total} pageSize={TRANSLATION_PAGE_SIZE} href={(p) => href(lang, status, p)} />
    </>
  );
}
