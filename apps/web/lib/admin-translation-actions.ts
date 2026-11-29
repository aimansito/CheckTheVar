"use server";

import { adminTranslationBulkSchema, adminTranslationReviewSchema } from "@checkthevar/shared";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/admin";
import { getSupabaseAdmin } from "@/lib/supabase/admin";

export type TranslationFormState = { error?: string; info?: string };

async function logAction(adminId: string, action: string, target: string, detail: Record<string, unknown>) {
  await getSupabaseAdmin().from("admin_actions").insert({ admin_id: adminId, action, target, detail });
}

/** Separa los campos option_<id> y clue_<pos> del formulario. */
function collect(form: FormData, prefix: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [k, v] of form.entries()) if (k.startsWith(prefix) && typeof v === "string") out[k.slice(prefix.length)] = v;
  return out;
}

/** Aprobar (con las correcciones que haya hecho el admin) o rechazar una traducción. */
export async function reviewTranslation(_prev: TranslationFormState, form: FormData): Promise<TranslationFormState> {
  const admin = await requireAdmin();
  const parsed = adminTranslationReviewSchema.safeParse({
    ...Object.fromEntries(form),
    options: collect(form, "option_"),
    clues: collect(form, "clue_"),
  });
  if (!parsed.success) return { error: "Revisa los textos: ninguno puede quedar vacío." };
  const { id, lang, decision, prompt, explanation, note, options, clues } = parsed.data;
  const db = getSupabaseAdmin();

  if (decision === "reject") {
    const { error } = await db
      .from("question_translation_drafts")
      .update({ status: "rejected", note: note || null, reviewed_at: new Date().toISOString(), reviewed_by: admin.id })
      .eq("question_id", id)
      .eq("language", lang);
    if (error) return { error: "No se pudo guardar." };
    await logAction(admin.id, "translation.reject", `question:${id}`, { lang, note: note || null });
    revalidatePath("/admin", "layout");
    return { info: "Rechazada." };
  }

  // Guarda primero las correcciones en el borrador y luego lo publica.
  const { error: upErr } = await db
    .from("question_translation_drafts")
    .update({
      prompt,
      explanation: explanation || null,
      note: note || null,
      options: Object.entries(options).map(([optionId, label]) => ({ option_id: Number(optionId), label })),
      clues: Object.entries(clues).map(([position, clue]) => ({ position: Number(position), clue })),
    })
    .eq("question_id", id)
    .eq("language", lang);
  if (upErr) return { error: "No se pudo guardar." };
  const { error } = await db.rpc("admin_translation_approve", { p_question: id, p_lang: lang, p_admin: admin.id });
  if (error) return { error: "No se pudo publicar la traducción." };
  await logAction(admin.id, "translation.approve", `question:${id}`, { lang });
  revalidatePath("/admin", "layout");
  return { info: "Aprobada y publicada." };
}

/** Aprueba sin cambios todas las traducciones listadas (una página del panel). */
export async function approveTranslations(form: FormData): Promise<void> {
  const admin = await requireAdmin();
  const parsed = adminTranslationBulkSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return;
  const { lang, ids } = parsed.data;
  const db = getSupabaseAdmin();
  let ok = 0;
  for (const id of ids) {
    const { error } = await db.rpc("admin_translation_approve", { p_question: id, p_lang: lang, p_admin: admin.id });
    if (!error) ok++;
  }
  await logAction(admin.id, "translation.approve_bulk", `lang:${lang}`, { ids, approved: ok });
  revalidatePath("/admin", "layout");
}
