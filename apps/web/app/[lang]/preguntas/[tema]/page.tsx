import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Corners } from "@/components/brand/Logo";
import { ArrowRightIcon, ChevronDownIcon } from "@/components/icons";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { JsonLd, breadcrumbSchema } from "@/components/seo/JsonLd";
import { LOCALES, LOCALE_TAGS, getDictionary, langFromParams, localePath } from "@/lib/i18n";
import { getTopicQuestions } from "@/lib/public-questions";
import { pageMetadata } from "@/lib/seo";
import { TOPICS, topicBySlug } from "@/lib/topics";

export function generateStaticParams() {
  return LOCALES.flatMap((lang) => TOPICS.map((t) => ({ lang, tema: t.slug })));
}

export async function generateMetadata({ params }: PageProps<"/[lang]/preguntas/[tema]">): Promise<Metadata> {
  const lang = await langFromParams(params);
  const { tema } = await params;
  const text = getDictionary(lang).seo.topics[tema];
  return text ? pageMetadata(lang, `/preguntas/${tema}`, text.title, text.description) : {};
}

/** Preguntas de un tema con su respuesta (para buscadores y para jugar entre amigos). */
export default async function TopicPage({ params }: PageProps<"/[lang]/preguntas/[tema]">) {
  const lang = await langFromParams(params);
  const { tema } = await params;
  const topic = topicBySlug(tema);
  const t = getDictionary(lang);
  const text = t.seo.topics[tema];
  if (!topic || !text) notFound();

  const questions = await getTopicQuestions(topic.category, lang);
  const others = TOPICS.filter((x) => x.slug !== topic.slug);
  const letters = ["A", "B", "C", "D", "E"];

  return (
    <>
      <SiteHeader lang={lang} />
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-10">
        <nav aria-label="breadcrumb" className="text-xs text-muted">
          <Link href={localePath(lang, "/")} className="hover:text-text">
            {t.seo.breadcrumbHome}
          </Link>{" "}
          /{" "}
          <Link href={localePath(lang, "/preguntas")} className="hover:text-text">
            {t.seo.topicsIndex.h1}
          </Link>
        </nav>
        <h1 className="mt-3 font-display text-5xl uppercase leading-none">{text.h1}</h1>
        <p className="mt-4 text-muted">{text.intro}</p>

        <ol className="mt-8 space-y-4">
          {questions.map((q, i) => (
            <li key={q.id} className="rounded-2xl border border-line bg-surface p-5">
              <h2 className="text-lg font-bold leading-snug">
                <span className="mr-2 font-display text-var">{i + 1}.</span>
                {q.prompt}
              </h2>
              <ul className="mt-3 grid gap-1.5 sm:grid-cols-2">
                {q.options.map((o, k) => (
                  <li key={o} className="flex items-center gap-2 text-sm text-muted">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded bg-bezel font-display text-xs text-var">{letters[k]}</span>
                    {o}
                  </li>
                ))}
              </ul>
              <details className="group mt-3">
                <summary className="flex cursor-pointer list-none items-center gap-1.5 text-sm font-bold text-var [&::-webkit-details-marker]:hidden">
                  {t.seo.topicLabels.showAnswer}
                  <ChevronDownIcon className="size-4 transition group-open:rotate-180" />
                </summary>
                <p className="mt-2 rounded-xl border border-var/40 bg-ok-bg/50 px-4 py-3 text-sm">
                  <span className="font-bold">{t.seo.topicLabels.answer}:</span> {q.answer}
                  {q.explanation && <span className="mt-1 block text-muted">{q.explanation}</span>}
                </p>
              </details>
            </li>
          ))}
        </ol>

        <div className="scanlines relative mt-10 overflow-hidden rounded-2xl border border-line bg-screen p-6 text-center">
          <Corners />
          <p className="relative font-display text-3xl uppercase">{t.seo.topicLabels.playTitle}</p>
          <p className="relative mx-auto mt-2 max-w-md text-sm text-muted">{t.seo.topicLabels.playText}</p>
          <Link
            href={localePath(lang, topic.play)}
            className="relative mt-5 inline-flex items-center gap-2 rounded-xl bg-var px-6 py-3.5 font-bold text-bg hover:brightness-110"
          >
            {t.seo.topicLabels.playCta}
            <ArrowRightIcon className="size-4" />
          </Link>
        </div>

        <h2 className="mt-10 text-lg font-bold">{t.seo.topicLabels.moreTopics}</h2>
        <ul className="mt-3 flex flex-wrap gap-2">
          {others.map((o) => (
            <li key={o.slug}>
              <Link
                href={localePath(lang, `/preguntas/${o.slug}`)}
                className="inline-block rounded-lg border border-line bg-surface px-3 py-1.5 text-sm font-semibold transition hover:border-var"
              >
                {t.seo.topics[o.slug]?.h1}
              </Link>
            </li>
          ))}
        </ul>
      </main>
      <SiteFooter lang={lang} />
      <JsonLd
        data={[
          {
            "@context": "https://schema.org",
            "@type": "Quiz",
            name: text.h1,
            description: text.description,
            inLanguage: LOCALE_TAGS[lang],
            about: { "@type": "Thing", name: text.h1 },
            hasPart: questions.map((q) => ({
              "@type": "Question",
              eduQuestionType: "Multiple choice",
              text: q.prompt,
              acceptedAnswer: { "@type": "Answer", text: q.answer },
              suggestedAnswer: q.options.filter((o) => o !== q.answer).map((o) => ({ "@type": "Answer", text: o })),
            })),
          },
          breadcrumbSchema(
            [
              { name: t.seo.breadcrumbHome, path: "/" },
              { name: t.seo.topicsIndex.h1, path: "/preguntas" },
              { name: text.h1, path: `/preguntas/${tema}` },
            ],
            lang,
          ),
        ]}
      />
    </>
  );
}
