import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { LOCALES, fmt, getDictionary, langFromParams, localePath, type Dictionary, type Locale } from "@/lib/i18n";
import { LEGAL_DOCS, LEGAL_UPDATED, type LegalDoc } from "@/lib/legal";

export function generateStaticParams() {
  return LOCALES.flatMap((lang) => Object.keys(LEGAL_DOCS).map((slug) => ({ lang, slug })));
}

export async function generateMetadata({ params }: PageProps<"/[lang]/legal/[slug]">): Promise<Metadata> {
  const lang = await langFromParams(params);
  const { slug } = await params;
  const doc = LEGAL_DOCS[slug];
  if (!doc) return { title: "Legal" };
  // En inglés y portugués el texto sigue en español: no se indexa (sería contenido duplicado).
  const meta = pageMetadata(lang, `/legal/${slug}`, doc.title, doc.intro);
  return lang === "es" ? meta : { ...meta, robots: { index: false, follow: true } };
}

/**
 * Los textos legales solo existen en español (es la versión válida). En inglés y portugués se
 * avisa arriba y se muestra el texto en español.
 */
export default async function LegalPage({ params }: PageProps<"/[lang]/legal/[slug]">) {
  const lang = await langFromParams(params);
  const t = getDictionary(lang);
  return (
    <>
      <SiteHeader lang={lang} />
      <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-12 sm:py-16">
        <Suspense fallback={<div className="h-96" aria-hidden />}>
          <LegalContent params={params} lang={lang} t={t} />
        </Suspense>
      </main>
      <SiteFooter lang={lang} />
    </>
  );
}

async function LegalContent({ params, lang, t }: { params: PageProps<"/[lang]/legal/[slug]">["params"]; lang: Locale; t: Dictionary }) {
  const { slug } = await params;
  const doc = LEGAL_DOCS[slug];
  if (!doc) notFound();
  return <LegalArticle doc={doc} current={slug} lang={lang} t={t} />;
}

function LegalArticle({ doc, current, lang, t }: { doc: LegalDoc; current: string; lang: Locale; t: Dictionary }) {
  return (
    <article>
      <nav className="flex flex-wrap gap-2 text-sm" aria-label={t.legal.docs}>
        {Object.entries(LEGAL_DOCS).map(([slug, d]) => (
          <Link
            key={slug}
            href={localePath(lang, `/legal/${slug}`)}
            aria-current={slug === current ? "page" : undefined}
            className={`rounded-full border px-3 py-1 transition ${
              slug === current ? "border-var text-text" : "border-line text-muted hover:text-text"
            }`}
          >
            {d.title}
          </Link>
        ))}
      </nav>
      {t.legal.onlySpanish && (
        <p className="mt-6 rounded-xl border border-line bg-surface px-4 py-3 text-sm text-muted">{t.legal.onlySpanish}</p>
      )}
      <div lang="es">
        <h1 className="mt-8 text-4xl font-bold tracking-tight text-balance sm:text-5xl">{doc.title}</h1>
        <p className="mt-3 text-xs text-muted">{fmt(getDictionary("es").legal.updated, { date: LEGAL_UPDATED })}</p>
        <p className="mt-6 text-lg leading-relaxed text-muted text-pretty">{doc.intro}</p>

        <div className="mt-10 space-y-10">
          {doc.sections.map((s) => (
            <section key={s.title}>
              <h2 className="text-xl font-bold">{s.title}</h2>
              <div className="mt-3 space-y-3 leading-relaxed text-muted">
                {s.body.map((b, i) =>
                  Array.isArray(b) ? (
                    <ul key={i} className="list-disc space-y-2 pl-5 marker:text-var">
                      {b.map((li) => (
                        <li key={li} className="text-pretty">
                          {li}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p key={i} className="text-pretty">
                      {b}
                    </p>
                  ),
                )}
              </div>
            </section>
          ))}
        </div>
      </div>
    </article>
  );
}
