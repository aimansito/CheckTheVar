import { ImageResponse } from "next/og";

export const OG_SIZE = { width: 1200, height: 630 };

/**
 * Imagen al compartir (WhatsApp, X, Telegram, Google Discover…) con la marca y el texto de la
 * página: mejora los clics cuando alguien comparte un juego o un tema concreto.
 */
export function brandedOgImage({ kicker, title, subtitle }: { kicker: string; title: string; subtitle: string }) {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "70px 80px",
          background: "#0A0D0B",
          backgroundImage: "radial-gradient(circle at 15% 0%, rgba(57,226,122,0.22), rgba(57,226,122,0) 55%)",
          color: "#FFFFFF",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 18, fontSize: 44, fontWeight: 900, letterSpacing: 2 }}>
          CHECK THE
          <span style={{ display: "flex", border: "5px solid #39E27A", borderRadius: 12, padding: "2px 16px", color: "#39E27A" }}>VAR</span>
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div
            style={{
              display: "flex",
              alignSelf: "flex-start",
              background: "#39E27A",
              color: "#0A0D0B",
              fontSize: 30,
              fontWeight: 900,
              padding: "6px 18px",
              borderRadius: 10,
              textTransform: "uppercase",
            }}
          >
            {kicker}
          </div>
          <div style={{ marginTop: 24, fontSize: title.length > 40 ? 66 : 80, fontWeight: 900, lineHeight: 1.05 }}>{title}</div>
          <div style={{ marginTop: 22, fontSize: 32, color: "#B7C2BC", lineHeight: 1.3 }}>{subtitle}</div>
        </div>
        <div style={{ display: "flex", fontSize: 28, color: "#39E27A", fontWeight: 700 }}>checkthevar.app</div>
      </div>
    ),
    OG_SIZE,
  );
}
