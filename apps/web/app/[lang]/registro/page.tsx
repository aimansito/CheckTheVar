import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import Link from "next/link";
import { Suspense } from "react";
import { AuthShell } from "@/components/auth/AuthShell";
import { SignUpForm } from "@/components/auth/AuthForms";
import { getDictionary, langFromParams, localePath } from "@/lib/i18n";
import { enabledOAuthProviders } from "@/lib/oauth";
import { safeNext } from "@/lib/safe-next";

export async function generateMetadata({ params }: PageProps<"/[lang]/registro">): Promise<Metadata> {
  const lang = await langFromParams(params);
  const t = getDictionary(lang);
  return pageMetadata(lang, "/registro", t.auth.signUpMeta, t.auth.signUpSub);
}

export default async function SignUpPage({ params, searchParams }: PageProps<"/[lang]/registro">) {
  const lang = await langFromParams(params);
  const t = getDictionary(lang).auth;
  const providers = enabledOAuthProviders();
  return (
    <AuthShell
      lang={lang}
      title={t.signUpTitle}
      accent="CHECK THE VAR"
      subtitle={t.signUpSub}
      footer={
        <>
          {t.haveAccount}{" "}
          <Link href={localePath(lang, "/entrar")} className="font-semibold text-text underline">
            {getDictionary(lang).common.signIn}
          </Link>
        </>
      }
    >
      <Suspense fallback={<SignUpForm providers={providers} />}>
        <WithNext searchParams={searchParams} providers={providers} />
      </Suspense>
    </AuthShell>
  );
}

async function WithNext({ searchParams, providers }: { searchParams: PageProps<"/[lang]/registro">["searchParams"]; providers: string[] }) {
  const { next } = await searchParams;
  return <SignUpForm providers={providers} next={safeNext(next) ?? undefined} />;
}
