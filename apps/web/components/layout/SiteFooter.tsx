import Link from "next/link";
import { Logo } from "@/components/brand/Logo";
import { CookieSettingsButton } from "@/components/layout/CookieConsent";
import { getDictionary, localePath, type Locale } from "@/lib/i18n";

export function SiteFooter({ lang }: { lang: Locale }) {
  const t = getDictionary(lang).footer;
  const href = (p: string) => localePath(lang, p);
  return (
    <footer className="mt-auto border-t border-line/60">
      <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-6 px-4 py-10 text-sm text-muted sm:flex-row sm:items-center">
        <Logo size="sm" href={href("/")} />
        <nav className="flex flex-wrap gap-x-6 gap-y-2">
          <Link href={href("/preguntas")} className="hover:text-text">
            {t.questions}
          </Link>
          <Link href={href("/legal/aviso")} className="hover:text-text">
            {t.legalNotice}
          </Link>
          <Link href={href("/legal/privacidad")} className="hover:text-text">
            {t.privacy}
          </Link>
          <Link href={href("/legal/cookies")} className="hover:text-text">
            {t.cookies}
          </Link>
          <CookieSettingsButton className="hover:text-text" />
          <a href="mailto:privacidad@checkthevar.app" className="hover:text-text">
            {t.contact}
          </a>
        </nav>
        <p>{t.disclaimer}</p>
      </div>
    </footer>
  );
}
