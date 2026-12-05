"use server";

import { refresh } from "next/cache";
import { valueChainFrom } from "@/lib/compass/compass";
import { field, INVALID, OK, recordId, type ActionResult } from "@/lib/coulisses/action-result";
import { requireOwner } from "@/server/owner";
import {
  createCompassProject,
  createDream,
  deleteCompassProject,
  deleteDream,
  setActiveCompassProject,
  updateCompassProject,
} from "@/server/repositories/compass.repo";
import { unlessMissing } from "@/server/unless-missing";
import { dreamSchema, optionalIdSchema, projectSchema } from "./schema";

export async function addDream(
  _previous: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  await requireOwner();
  const parsed = dreamSchema.safeParse({
    title: field(formData, "title"),
    description: field(formData, "description"),
    horizon: field(formData, "horizon"),
  });
  if (!parsed.success) return INVALID;
  await createDream(parsed.data);
  refresh();
  return OK;
}

export async function removeDream(formData: FormData): Promise<void> {
  await requireOwner();
  const id = recordId.safeParse(field(formData, "id"));
  if (!id.success) return;
  await unlessMissing(() => deleteDream(id.data));
  refresh();
}

/** Ajoute un projet à la boîte, ou modifie celui dont l'identifiant est envoyé. */
export async function saveProject(
  _previous: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  await requireOwner();
  const parsed = projectSchema.safeParse({
    id: field(formData, "id"),
    title: field(formData, "title"),
    feasibilityScore: field(formData, "feasibilityScore"),
    impactScore: field(formData, "impactScore"),
    itilStep: field(formData, "itilStep"),
    dreamId: field(formData, "dreamId"),
  });
  if (!parsed.success) return INVALID;
  const { id, ...values } = parsed.data;
  const data = { ...values, valueChainActivities: valueChainFrom(formData.getAll("valueChain")) };
  const result = id ? await unlessMissing(() => updateCompassProject(id, data)) : OK;
  if (!id) await createCompassProject(data);
  refresh();
  return result;
}

/** Le projet affiché sur le tableau de bord ; un seul à la fois. Vide pour n'en garder aucun. */
export async function makeProjectActive(formData: FormData): Promise<void> {
  await requireOwner();
  const id = optionalIdSchema.safeParse(field(formData, "id"));
  if (!id.success) return;
  await unlessMissing(() => setActiveCompassProject(id.data));
  refresh();
}

export async function removeProject(formData: FormData): Promise<void> {
  await requireOwner();
  const id = recordId.safeParse(field(formData, "id"));
  if (!id.success) return;
  await unlessMissing(() => deleteCompassProject(id.data));
  refresh();
}
