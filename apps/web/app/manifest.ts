import type { MetadataRoute } from "next";

/** Web instalable (PWA): "Añadir a pantalla de inicio" en el móvil abre el juego como una app. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "CHECK THE VAR — Quiz de fútbol",
    short_name: "CHECK THE VAR",
    description: "Quiz de fútbol diario: reto diario, Grid, adivina el jugador y ligas con amigos.",
    start_url: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#0A0D0B",
    theme_color: "#0A0D0B",
    categories: ["games", "sports", "trivia"],
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml" },
      { src: "/apple-icon", sizes: "180x180", type: "image/png" },
    ],
  };
}
