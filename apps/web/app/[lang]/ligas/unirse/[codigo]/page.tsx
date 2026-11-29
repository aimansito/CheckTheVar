import type { Metadata } from "next";
import Link from "next/link";
import { JoinLeagueForm } from "@/components/leagues/LeagueForms";
import { fmt, getDictionary, langFromParams, localePath, type Dictionary, type Locale } from "@/lib/i18n";
import { currentUserId, inviteInfo } from "@/lib/leagues";

export async function generateMetadata({ params }: PageProps<"/[lang]/ligas/unirse/[codigo]">): Promise<Metadata> {
  return { title: getDictionary(await langFromParams(params)).leagues.inviteMeta, robots: { index: false, follow: false } };
}

/** Marco (AuthShell) y Suspense: en layout.tsx. */
export default async function InvitePage({ params }: PageProps<"/[lang]/ligas/unirse/[codigo]">) {
  const lang = await langFromParams(params);
  return <Invite params={params} lang={lang} t={getDictionary(lang)} />;
}

async function Invite({ params, lang, t }: { params: PageProps<"/[lang]/ligas/unirse/[codigo]">["params"]; lang: Locale; t: Dictionary }) {
  const code = (await params).codigo.toUpperCase();
  const valid = /^[A-HJKMNP-Z2-9]{6}$/.test(code);
  const [league, userId] = await Promise.all([valid ? inviteInfo(code) : null, currentUserId()]);

  if (!league) {
    return <p className="text-muted">{t.leagues.badCode}</p>;
  }

  const next = `/ligas/unirse/${code}`;
  return (
    <div>
      <p className="font-display text-3xl uppercase">{league.name}</p>
      <p className="mt-1 text-sm text-muted">{fmt(t.leagues.membersCount, { n: league.members, max: league.maxMembers })}</p>
      <div className="mt-5">
        {userId ? (
          <JoinLeagueForm defaultCode={code} />
        ) : (
          <>
            <p className="text-sm text-muted">{t.leagues.needAccount}</p>
            <div className="mt-4 flex flex-wrap gap-3">
              <Link href={localePath(lang, `/registro?next=${encodeURIComponent(next)}`)} className="rounded-xl bg-var px-6 py-3.5 font-bold text-bg">
                {t.leagues.createAccount}
              </Link>
              <Link href={localePath(lang, `/entrar?next=${encodeURIComponent(next)}`)} className="rounded-xl border border-line bg-surface px-6 py-3.5 font-bold">
                {t.common.signIn}
              </Link>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
