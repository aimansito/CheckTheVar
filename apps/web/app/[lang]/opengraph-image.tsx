import { ImageResponse } from "next/og";
import { getDictionary, langFromParams } from "@/lib/i18n";

export const alt = "CHECK THE VAR";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/** Imagen al compartir la web en WhatsApp, X, Telegram, etc., en el idioma de la página. */
export default async function OpengraphImage({ params }: { params: Promise<{ lang: string }> }) {
  const t = getDictionary(await langFromParams(params)).seo;
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: "80px",
          background: "#0A0D0B",
          color: "#FFFFFF",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 24, fontSize: 64, fontWeight: 900, letterSpacing: 2 }}>
          CHECK THE
          <span style={{ display: "flex", border: "6px solid #39E27A", borderRadius: 16, padding: "4px 20px", color: "#39E27A" }}>VAR</span>
        </div>
        <div style={{ marginTop: 48, fontSize: 84, fontWeight: 900, lineHeight: 1.05 }}>{t.ogTitleA}</div>
        <div style={{ fontSize: 84, fontWeight: 900, lineHeight: 1.05, color: "#39E27A" }}>{t.ogTitleB}</div>
        <div style={{ marginTop: 40, fontSize: 32, color: "#A9B5AE" }}>{t.ogModes}</div>
      </div>
    ),
    size,
  );
}
