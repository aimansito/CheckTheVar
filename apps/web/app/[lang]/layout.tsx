import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Analytics } from "@vercel/analytics/next";
import { I18nProvider } from "@/components/i18n/I18nProvider";
import { CookieConsent } from "@/components/layout/CookieConsent";
import { anton, inter } from "@/lib/fonts";
import { LOCALES, LOCALE_TAGS, getDictionary, isLocale } from "@/lib/i18n";
import { SITE_NAME, SITE_URL } from "@/lib/site";
import "../globals.css";

export function generateStaticParams() {
  return LOCALES.map((lang) => ({ lang }));
}

export async function generateMetadata({ params }: LayoutProps<"/[lang]">): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  const t = getDictionary(lang).meta;
  return {
    metadataBase: new URL(SITE_URL),
    title: { default: t.title, template: "%s · CHECK THE VAR" },
    description: t.description,
    applicationName: SITE_NAME,
    // Canónica, hreflang y og:url: los pone cada página pública con pageMetadata() (lib/seo.ts).
    // Aquí no: una URL relativa apuntaría a /es/..., la ruta interna del español, que redirige.
    openGraph: {
      type: "website",
      siteName: SITE_NAME,
      locale: t.ogLocale,
      title: t.ogTitle,
      description: t.description,
    },
    twitter: { card: "summary_large_image" },
    // Verificación de Google Search Console por etiqueta HTML (opcional si se verifica por DNS).
    verification: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION
      ? { google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION }
      : undefined,
  };
}

export const viewport: Viewport = {
  themeColor: "#0A0D0B",
};

export default async function LangLayout({ children, params }: LayoutProps<"/[lang]">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  return (
    // suppressHydrationWarning: algunas extensiones del navegador (p. ej. UI.Vision/Kantu) añaden
    // atributos a <html> antes de hidratar. Solo afecta a los atributos de esta etiqueta.
    <html lang={LOCALE_TAGS[lang]} className={`${anton.variable} ${inter.variable} h-full antialiased`} suppressHydrationWarning>
      <body className="min-h-full flex flex-col bg-bg text-text font-sans">
        <I18nProvider lang={lang} dict={getDictionary(lang)}>
          {children}
          {/* Suspense: el aviso lee la ruta actual (usePathname), que solo existe en el navegador. */}
          <Suspense fallback={null}>
            <CookieConsent />
          </Suspense>
        </I18nProvider>
        {/* Vercel Web Analytics: sin cookies ni datos personales, no necesita consentimiento. */}
        <Analytics />
      </body>
    </html>
  );
}
