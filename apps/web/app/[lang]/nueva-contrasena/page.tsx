import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AuthShell } from "@/components/auth/AuthShell";
import { NewPasswordForm } from "@/components/auth/AuthForms";
import { getCurrentProfile } from "@/lib/auth";
import { getDictionary, langFromParams, localePath, type Locale } from "@/lib/i18n";

export async function generateMetadata({ params }: PageProps<"/[lang]/nueva-contrasena">): Promise<Metadata> {
  return { title: getDictionary(await langFromParams(params)).auth.newPassMeta, robots: { index: false, follow: false } };
}

export default async function NewPasswordPage({ params }: PageProps<"/[lang]/nueva-contrasena">) {
  const lang = await langFromParams(params);
  const t = getDictionary(lang).auth;
  return (
    <AuthShell
      lang={lang}
      title={t.newPassTitle}
      accent={t.passAccent}
      subtitle={t.newPassSub}
      footer={
        <Link href={localePath(lang, "/perfil")} className="font-semibold text-text underline">
          {t.goToProfile}
        </Link>
      }
    >
      <Suspense fallback={<p className="text-sm text-muted">{t.checkingLink}</p>}>
        <Guarded lang={lang} />
      </Suspense>
    </AuthShell>
  );
}

async function Guarded({ lang }: { lang: Locale }) {
  if (!(await getCurrentProfile())) redirect(localePath(lang, "/entrar?error=enlace"));
  return <NewPasswordForm />;
}
