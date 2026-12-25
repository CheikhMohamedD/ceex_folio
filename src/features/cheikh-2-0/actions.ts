"use server";

import { refresh } from "next/cache";
import { verdictFor } from "@/lib/cheikh/gate";
import { field, INVALID, recordId, type ActionResult } from "@/lib/coulisses/action-result";
import { requireOwner } from "@/server/owner";
import {
  createFramingSheet,
  parkFramingSheet,
  resetRoadmap,
  setRoadmapTask,
} from "@/server/repositories/cheikh.repo";
import { unlessMissing } from "@/server/unless-missing";
import { framingSheetSchema, roadmapToggleSchema } from "./schema";

/** Coche ou décoche une tâche de la feuille de route. */
export async function toggleRoadmapTask(id: string, done: boolean): Promise<ActionResult> {
  await requireOwner();
  const parsed = roadmapToggleSchema.safeParse({ id, done });
  if (!parsed.success) return INVALID;
  const result = await unlessMissing(() => setRoadmapTask(parsed.data.id, parsed.data.done));
  refresh();
  return result;
}

/** La même chose depuis la fiche : un formulaire, un clic. */
export async function checkRoadmapTask(formData: FormData): Promise<void> {
  await toggleRoadmapTask(field(formData, "id"), field(formData, "done") === "true");
}

/** « Tout décocher ». */
export async function resetRoadmapTasks(): Promise<void> {
  await requireOwner();
  await resetRoadmap();
  refresh();
}

export type SaveSheetResult = { ok: true; id: string } | { ok: false };

/**
 * Chaque export du dossier PDF enregistre sa fiche : l'historique ne se perd plus.
 * Le verdict est recalculé ici à partir des réponses, jamais repris du navigateur.
 */
export async function saveFramingSheet(input: unknown): Promise<SaveSheetResult> {
  await requireOwner();
  const parsed = framingSheetSchema.safeParse(input);
  if (!parsed.success) return { ok: false };
  const { id } = await createFramingSheet({
    ...parsed.data,
    verdict: verdictFor(parsed.data.gateAnswers),
  });
  refresh();
  return { ok: true, id };
}

/** Une idée au parking part dans la Boîte à projets de la Boussole, en un clic. */
export async function parkSheetInCompass(formData: FormData): Promise<void> {
  await requireOwner();
  const id = recordId.safeParse(field(formData, "id"));
  if (!id.success) return;
  await parkFramingSheet(id.data);
  refresh();
}
