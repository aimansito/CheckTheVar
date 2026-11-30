import Link from "next/link";
import { CheckIcon } from "@/components/icons";
import { JsonLd, breadcrumbSchema, faqSchema, gameSchema } from "@/components/seo/JsonLd";
import { MODES, type ModeInfo } from "@/lib/game/modes";
import { localePath, type Dictionary, type Locale } from "@/lib/i18n";

/**
 * Debajo de cada juego: qué es, cómo se juega y preguntas frecuentes. Se pinta en el servidor
 * (Google lo lee aunque el juego se cargue en el navegador) y enlaza al resto de juegos.
 */
export function ModeAbout({ info, lang, t }: { info: ModeInfo; lang: Locale; t: Dictionary }) {
  const seo = t.seo.modes[info.slug];
  const name = t.modes[info.slug]?.name ?? info.name;
  if (!seo) return null;
  const path = `/jugar/${info.path}`;
  const others = MODES.filter((m) => m.available && m.slug !== info.slug);

  return (
    <section className="border-t border-line/60 bg-surface/30">
      <JsonLd
        data={[
          gameSchema(lang, path, name, seo.description),
          breadcrumbSchema(
            [
              { name: t.seo.breadcrumbHome, path: "/" },
              { name: t.seo.breadcrumbGames, path: "/jugar" },
              { name, path },
            ],
            lang,
          ),
          ...(seo.faq.length ? [faqSchema(seo.faq)] : []),
        ]}
      />
      <div className="mx-auto max-w-3xl px-4 py-14">
        <nav aria-label="breadcrumb" className="text-xs text-muted">
          <Link href={localePath(lang, "/")} className="hover:text-text">
            {t.seo.breadcrumbHome}
          </Link>{" "}
          /{" "}
          <Link href={localePath(lang, "/jugar")} className="hover:text-text">
            {t.seo.breadcrumbGames}
          </Link>{" "}
          / <span className="text-text">{name}</span>
        </nav>
        <h2 className="mt-3 font-display text-4xl uppercase leading-none">{seo.title}</h2>
        <p className="mt-4 text-muted">{seo.intro}</p>

        {seo.points.length > 0 && (
          <>
            <h3 className="mt-8 text-lg font-bold">{t.seo.aboutTitle}</h3>
            <ul className="mt-3 space-y-2">
              {seo.points.map((p) => (
                <li key={p} className="flex items-start gap-3 text-muted">
                  <CheckIcon className="mt-1 size-4 text-var" />
                  {p}
                </li>
              ))}
            </ul>
          </>
        )}

        {seo.faq.length > 0 && (
          <>
            <h3 className="mt-8 text-lg font-bold">{t.seo.faqTitle}</h3>
            <dl className="mt-3 space-y-4">
              {seo.faq.map((f) => (
                <div key={f.q}>
                  <dt className="font-semibold">{f.q}</dt>
                  <dd className="mt-1 text-muted">{f.a}</dd>
                </div>
              ))}
            </dl>
          </>
        )}

        <h3 className="mt-10 text-lg font-bold">{t.common.otherGames}</h3>
        <ul className="mt-3 flex flex-wrap gap-2">
          {others.map((m) => (
            <li key={m.slug}>
              <Link
                href={localePath(lang, `/jugar/${m.path}`)}
                className="inline-block rounded-lg border border-line bg-surface px-3 py-1.5 text-sm font-semibold transition hover:border-var"
              >
                {t.modes[m.slug]?.name ?? m.name}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
