/**
 * Páginas de preguntas por tema (/preguntas/<slug>): cada una enseña las preguntas 'public' de
 * una categoría, con su respuesta, y lleva a jugar. La URL es igual en todos los idiomas.
 */
export const TOPICS = [
  { slug: "mundial", category: "mundial", play: "/jugar/diario" },
  { slug: "champions", category: "champions", play: "/jugar/diario" },
  { slug: "eurocopa", category: "eurocopa", play: "/jugar/diario" },
  { slug: "balon-de-oro", category: "premios", play: "/jugar/adivina-el-jugador" },
  { slug: "fichajes", category: "fichajes", play: "/jugar/mas-o-menos" },
  { slug: "leyendas", category: "leyendas", play: "/jugar/trayectoria" },
] as const;

export type TopicSlug = (typeof TOPICS)[number]["slug"];
export const topicBySlug = (slug: string) => TOPICS.find((t) => t.slug === slug);
