import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AuthShell } from "@/components/auth/AuthShell";
import { NewPasswordForm } from "@/components/auth/AuthForms";
import { getCurrentProfile } from "@/lib/auth";
import { getDictionary, langFromParams, localePath, type Locale } from "@/lib/i18n";

export async function generateMetadata({ params }: PageProps<"/[lang]/perfil/seguridad">): Promise<Metadata> {
  return { title: getDictionary(await langFromParams(params)).auth.changePassMeta, robots: { index: false, follow: false } };
}

export default async function SecurityPage({ params }: PageProps<"/[lang]/perfil/seguridad">) {
  const lang = await langFromParams(params);
  const t = getDictionary(lang);
  return (
    <AuthShell
      lang={lang}
      title={t.auth.changePassTitle}
      accent={t.auth.passAccent}
      subtitle={t.auth.changePassSub}
      footer={
        <Link href={localePath(lang, "/perfil")} className="font-semibold text-text underline">
          {t.auth.backToProfile}
        </Link>
      }
    >
      <Suspense fallback={<p className="text-sm text-muted">{t.common.loading}</p>}>
        <Guarded lang={lang} />
      </Suspense>
    </AuthShell>
  );
}

async function Guarded({ lang }: { lang: Locale }) {
  if (!(await getCurrentProfile())) redirect(localePath(lang, "/entrar"));
  return <NewPasswordForm />;
}
