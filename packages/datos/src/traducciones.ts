// Traducciones de preguntas (inglés y portugués). Nunca se publican directamente: entran como
// BORRADOR y se aprueban una a una (o por páginas) en el panel de admin → Traducciones.
//
// Uso (desde la raíz):
//   pnpm traducciones:exportar --idioma=en [--limite=200]
//       → docs/traducciones/pendientes-en.json: preguntas publicadas sin traducción (texto en español)
//   pnpm traducciones:importar --idioma=en docs/traducciones/en/lote-001.json […]
//       → valida y guarda como borrador (estado "pending"). Reimportar sustituye el borrador
//         si aún no está aprobado.
//
// Formato de un lote traducido: el mismo que el exportado, con el texto ya traducido.
//   [{ "question_id": 1, "prompt": "…", "explanation": "…",
//      "options": [{ "option_id": 10, "label": "…" }], "clues": [{ "position": 1, "clue": "…" }] }]
// Reglas: no cambiar ids, no inventar datos, los nombres propios se dejan como están.
// Credenciales: NEXT_PUBLIC_SUPABASE_URL y SUPABASE_SECRET_KEY del entorno o de apps/web/.env.local.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");
const OUT_DIR = resolve(ROOT, "docs/traducciones");

// pnpm deja pasar el separador "--" como argumento: se ignora.
const [command, ...rest] = process.argv.slice(2).filter((a) => a !== "--");
const flag = (name: string) => rest.find((a) => a.startsWith(`--${name}=`))?.split("=")[1];
const files = rest.filter((a) => !a.startsWith("--"));
const lang = flag("idioma");
if (lang !== "en" && lang !== "pt") {
  console.error("Indica el idioma: --idioma=en o --idioma=pt");
  process.exit(1);
}

const envFile = resolve(ROOT, "apps/web/.env.local");
if (!process.env.SUPABASE_SECRET_KEY && existsSync(envFile)) process.loadEnvFile(envFile);
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SECRET_KEY;
if (!url || !key) {
  console.error("Faltan NEXT_PUBLIC_SUPABASE_URL o SUPABASE_SECRET_KEY (entorno o apps/web/.env.local).");
  process.exit(1);
}
const db = createClient(url, key, { auth: { persistSession: false } });
console.log(`Base de datos: ${new URL(url).host}`);

const itemSchema = z.object({
  question_id: z.number().int().positive(),
  prompt: z.string().trim().min(3).max(500),
  explanation: z.string().trim().max(1000).nullable().optional(),
  options: z.array(z.object({ option_id: z.number().int().positive(), label: z.string().trim().min(1).max(200) })).default([]),
  clues: z.array(z.object({ position: z.number().int().min(1).max(20), clue: z.string().trim().min(1).max(300) })).default([]),
});
type Item = z.infer<typeof itemSchema>;

if (command === "exportar") {
  const limit = Number(flag("limite") ?? 2000);
  const { data, error } = await db.rpc("translation_export", { p_lang: lang, p_limit: limit });
  if (error) throw new Error(error.message);
  mkdirSync(OUT_DIR, { recursive: true });
  const out = resolve(OUT_DIR, `pendientes-${lang}.json`);
  writeFileSync(out, `${JSON.stringify(data, null, 2)}\n`);
  console.log(`${(data as unknown[]).length} preguntas sin traducir → ${out}`);
} else if (command === "importar") {
  if (!files.length) {
    console.error("Indica los lotes traducidos a importar.");
    process.exit(1);
  }
  let items: Item[] = [];
  for (const f of files) {
    // pnpm --filter ejecuta desde packages/datos: las rutas relativas se leen desde la raíz.
    const path = existsSync(f) ? resolve(f) : resolve(ROOT, f);
    const parsed = z.array(itemSchema).safeParse(JSON.parse(readFileSync(path, "utf8")));
    if (!parsed.success) {
      console.error(`ERROR en ${f}:`, parsed.error.issues.slice(0, 5));
      process.exit(1);
    }
    items = items.concat(parsed.data);
  }

  // Comprueba que cada pregunta y cada opción existen y casan (no se importa nada si algo falla).
  const ids = [...new Set(items.map((i) => i.question_id))];
  // En bloques: con muchos ids, una sola consulta supera el largo máximo de la URL.
  const chunks = Array.from({ length: Math.ceil(ids.length / 200) }, (_, k) => ids.slice(k * 200, k * 200 + 200));
  const owner = new Map<number, number>();
  const approvedIds = new Set<number>();
  for (const chunk of chunks) {
    const { data: opts, error } = await db.from("question_options").select("id, question_id").in("question_id", chunk);
    if (error) throw new Error(error.message);
    for (const o of opts ?? []) owner.set(Number(o.id), Number(o.question_id));
    const { data: approved, error: apErr } = await db
      .from("question_translation_drafts")
      .select("question_id")
      .eq("language", lang)
      .eq("status", "approved")
      .in("question_id", chunk);
    if (apErr) throw new Error(apErr.message);
    for (const r of approved ?? []) approvedIds.add(Number(r.question_id));
  }
  const optionCount = new Map<number, number>();
  for (const q of owner.values()) optionCount.set(q, (optionCount.get(q) ?? 0) + 1);
  const errors: string[] = [];
  for (const i of items) {
    const expected = optionCount.get(i.question_id) ?? 0;
    if (i.options.length !== expected) errors.push(`pregunta ${i.question_id}: ${i.options.length} opciones, se esperaban ${expected}`);
    for (const o of i.options) if (owner.get(o.option_id) !== i.question_id) errors.push(`pregunta ${i.question_id}: opción ${o.option_id} no es suya`);
  }
  if (errors.length) {
    for (const e of errors.slice(0, 20)) console.error("ERROR:", e);
    console.error(`${errors.length} errores: no se importa nada.`);
    process.exit(1);
  }

  // No pisa traducciones ya aprobadas.
  const skip = approvedIds;
  const rows = items
    .filter((i) => !skip.has(i.question_id))
    .map((i) => ({
      question_id: i.question_id,
      language: lang,
      prompt: i.prompt,
      explanation: i.explanation ?? null,
      options: i.options,
      clues: i.clues,
      status: "pending",
      source: flag("fuente") ?? "claude",
      note: null,
      reviewed_at: null,
      reviewed_by: null,
    }));
  for (let k = 0; k < rows.length; k += 200) {
    const { error: upErr } = await db.from("question_translation_drafts").upsert(rows.slice(k, k + 200));
    if (upErr) throw new Error(upErr.message);
  }
  console.log(`${rows.length} borradores guardados (${skip.size} ya aprobados, sin tocar). Revísalos en Admin → Traducciones.`);
} else {
  console.error("Uso: traducciones exportar|importar --idioma=en|pt [archivos…]");
  process.exit(1);
}
