import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRightIcon } from "@/components/icons";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { JsonLd, breadcrumbSchema } from "@/components/seo/JsonLd";
import { fmt, getDictionary, langFromParams, localePath } from "@/lib/i18n";
import { getTopicCounts } from "@/lib/public-questions";
import { pageMetadata } from "@/lib/seo";
import { TOPICS } from "@/lib/topics";

export async function generateMetadata({ params }: PageProps<"/[lang]/preguntas">): Promise<Metadata> {
  const lang = await langFromParams(params);
  const t = getDictionary(lang).seo.topicsIndex;
  return pageMetadata(lang, "/preguntas", t.title, t.description);
}

/** Índice de preguntas por tema. */
export default async function TopicsIndexPage({ params }: PageProps<"/[lang]/preguntas">) {
  const lang = await langFromParams(params);
  const t = getDictionary(lang);
  const counts = await getTopicCounts();

  return (
    <>
      <SiteHeader lang={lang} />
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-10">
        <h1 className="font-display text-5xl uppercase leading-none">{t.seo.topicsIndex.h1}</h1>
        <p className="mt-4 max-w-3xl text-muted">{t.seo.topicsIndex.intro}</p>
        <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {TOPICS.map((topic) => {
            const text = t.seo.topics[topic.slug];
            if (!text) return null;
            return (
              <li key={topic.slug}>
                <Link
                  href={localePath(lang, `/preguntas/${topic.slug}`)}
                  className="flex h-full flex-col rounded-2xl border border-line bg-surface p-5 transition hover:border-var"
                >
                  <h2 className="font-display text-2xl uppercase leading-tight">{text.h1}</h2>
                  <p className="mt-2 text-sm text-muted">{text.intro}</p>
                  <span className="mt-auto inline-flex items-center gap-1 pt-4 text-sm font-bold text-var">
                    {fmt(t.seo.topicsIndex.count, { n: counts[topic.category] ?? 0 })}
                    <ArrowRightIcon className="size-4" />
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </main>
      <SiteFooter lang={lang} />
      <JsonLd
        data={breadcrumbSchema(
          [
            { name: t.seo.breadcrumbHome, path: "/" },
            { name: t.seo.topicsIndex.h1, path: "/preguntas" },
          ],
          lang,
        )}
      />
    </>
  );
}
