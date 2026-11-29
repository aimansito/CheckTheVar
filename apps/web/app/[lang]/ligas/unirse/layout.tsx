import Link from "next/link";
import { Suspense } from "react";
import { AuthShell } from "@/components/auth/AuthShell";
import { getDictionary, langFromParams, localePath } from "@/lib/i18n";

/** Marco de la invitación. Solo lee el idioma; el código lo lee la página dentro del Suspense. */
export default async function InviteLayout({ children, params }: LayoutProps<"/[lang]/ligas/unirse">) {
  const lang = await langFromParams(params);
  const t = getDictionary(lang);
  return (
    <AuthShell
      lang={lang}
      title={t.leagues.invitedA}
      accent={t.leagues.invitedB}
      subtitle={t.leagues.invitedSub}
      footer={
        <Link href={localePath(lang, "/ligas")} className="font-semibold text-text underline">
          {t.leagues.goToMine}
        </Link>
      }
    >
      <Suspense fallback={<p className="text-muted">{t.leagues.searching}</p>}>{children}</Suspense>
    </AuthShell>
  );
}
