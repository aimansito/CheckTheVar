import type { Metadata } from "next";
import Link from "next/link";
import { AuthShell } from "@/components/auth/AuthShell";
import { ResetRequestForm } from "@/components/auth/AuthForms";
import { getDictionary, langFromParams, localePath } from "@/lib/i18n";

export async function generateMetadata({ params }: PageProps<"/[lang]/recuperar">): Promise<Metadata> {
  return { title: getDictionary(await langFromParams(params)).auth.resetMeta, robots: { index: false, follow: false } };
}

export default async function ResetPage({ params }: PageProps<"/[lang]/recuperar">) {
  const lang = await langFromParams(params);
  const t = getDictionary(lang).auth;
  return (
    <AuthShell
      lang={lang}
      title={t.resetTitle}
      accent={t.resetAccent}
      subtitle={t.resetSub}
      footer={
        <Link href={localePath(lang, "/entrar")} className="font-semibold text-text underline">
          {t.backToSignIn}
        </Link>
      }
    >
      <ResetRequestForm />
    </AuthShell>
  );
}
