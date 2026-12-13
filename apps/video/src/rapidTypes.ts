/**
 * "Ronda rápida": 5 preguntas seguidas, cada una un poco más corta que la anterior.
 * Pensado para enganchar en el primer segundo y provocar comentarios ("¿cuántas acertaste?").
 */
export type RapidQuestion = { prompt: string; options: string[]; correct_index: number };

export type RapidItem = {
  slug: string;
  /** Tema en la etiqueta superior: "Especial Mundial". */
  theme: string;
  questions: RapidQuestion[];
  /** Fuente de cada dato (no sale en el vídeo; para revisar). */
  source: string;
};

export const RF = {
  fps: 30,
  hook: 36, // 1,2 s: el gancho ya se ve en el fotograma 0
  /** Tiempo para responder cada pregunta: cada vez menos. */
  ask: [72, 66, 60, 57, 54],
  reveal: 21, // 0,7 s con la respuesta
  outro: 66, // 2,2 s
};

/** Frame de inicio de cada pregunta y duración total. */
export function rapidTimeline(item: RapidItem) {
  const starts: number[] = [];
  let f = RF.hook;
  item.questions.forEach((_, i) => {
    starts.push(f);
    f += (RF.ask[i] ?? RF.ask[RF.ask.length - 1]!) + RF.reveal;
  });
  return { starts, outroStart: f, total: f + RF.outro };
}

export const askOf = (i: number) => RF.ask[i] ?? RF.ask[RF.ask.length - 1]!;

export function assertRapidItem(raw: unknown): RapidItem {
  const it = raw as RapidItem;
  if (!it || typeof it.slug !== "string" || !Array.isArray(it.questions) || it.questions.length < 3) {
    throw new Error(`Ronda rápida mal formada: ${JSON.stringify(raw).slice(0, 120)}`);
  }
  for (const q of it.questions) {
    if (!q.prompt || !Array.isArray(q.options) || q.options.length < 2 || q.options.length > 3 || !(q.correct_index in q.options)) {
      throw new Error(`Pregunta mal formada en ${it.slug}: ${q.prompt}`);
    }
  }
  return it;
}
