"use client";

import Link from "next/link";
import { useI18n } from "@/components/i18n/I18nProvider";

/** 404 de la web pública, en el idioma de la ruta. */
export default function NotFound() {
  const { t, href } = useI18n();
  return (
    <main className="glow-top flex flex-1 flex-col items-center justify-center px-4 py-24 text-center">
      <p className="font-display text-8xl text-var text-glow">404</p>
      <h1 className="mt-2 font-display text-5xl uppercase">{t.notFound.title}</h1>
      <p className="mt-3 text-muted">{t.notFound.text}</p>
      <Link href={href("/")} className="mt-8 rounded-xl bg-var px-6 py-3.5 font-bold text-bg hover:brightness-110">
        {t.notFound.home}
      </Link>
    </main>
  );
}
