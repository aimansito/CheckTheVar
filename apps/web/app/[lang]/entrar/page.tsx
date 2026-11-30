import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import Link from "next/link";
import { Suspense } from "react";
import { AuthShell } from "@/components/auth/AuthShell";
import { SignInForm } from "@/components/auth/AuthForms";
import { getDictionary, langFromParams, localePath } from "@/lib/i18n";
import { enabledOAuthProviders } from "@/lib/oauth";
import { safeNext } from "@/lib/safe-next";

export async function generateMetadata({ params }: PageProps<"/[lang]/entrar">): Promise<Metadata> {
  const lang = await langFromParams(params);
  const t = getDictionary(lang);
  return pageMetadata(lang, "/entrar", t.auth.signInMeta, t.auth.signInSub);
}

export default async function SignInPage({ params, searchParams }: PageProps<"/[lang]/entrar">) {
  const lang = await langFromParams(params);
  const t = getDictionary(lang).auth;
  const providers = enabledOAuthProviders();
  return (
    <AuthShell
      lang={lang}
      title={t.signInTitle}
      accent={t.signInAccent}
      subtitle={t.signInSub}
      footer={
        <>
          {t.noAccount}{" "}
          <Link href={localePath(lang, "/registro")} className="font-semibold text-text underline">
            {t.signUpFree}
          </Link>
        </>
      }
    >
      <Suspense fallback={<SignInForm providers={providers} />}>
        <SignInWithParams searchParams={searchParams} providers={providers} />
      </Suspense>
    </AuthShell>
  );
}

async function SignInWithParams({ searchParams, providers }: { searchParams: PageProps<"/[lang]/entrar">["searchParams"]; providers: string[] }) {
  const { error, next } = await searchParams;
  return <SignInForm linkError={typeof error === "string" ? error : undefined} providers={providers} next={safeNext(next) ?? undefined} />;
}
