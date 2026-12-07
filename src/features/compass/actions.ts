"use server";

import { refresh } from "next/cache";
import {
  mergeValueChain,
  milestonesFromLines,
  VALUE_CHAIN,
  type ValueChainStep,
} from "@/lib/compass/compass";
import {
  field,
  INVALID,
  NOT_FOUND,
  OK,
  recordId,
  type ActionResult,
} from "@/lib/coulisses/action-result";
import { requireOwner } from "@/server/owner";
import {
  createCompassProject,
  createDream,
  deleteCompassProject,
  deleteDream,
  findDreamMilestones,
  setActiveCompassProject,
  setDreamMilestones,
  updateCompassProject,
  updateDream,
} from "@/server/repositories/compass.repo";
import { unlessMissing } from "@/server/unless-missing";
import { dreamSchema, milestoneToggleSchema, optionalIdSchema, projectSchema } from "./schema";

/** Ajoute un rêve, ou modifie celui dont l'identifiant est envoyé. */
export async function saveDream(
  _previous: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  await requireOwner();
  const parsed = dreamSchema.safeParse({
    id: field(formData, "id"),
    title: field(formData, "title"),
    why: field(formData, "why"),
    horizon: field(formData, "horizon"),
    obstacle: field(formData, "obstacle"),
    firstStep: field(formData, "firstStep"),
    milestones: field(formData, "milestones"),
  });
  if (!parsed.success) return INVALID;
  const { id, milestones: lines, ...values } = parsed.data;
  if (!id) {
    await createDream({ ...values, milestones: milestonesFromLines(lines, []) });
    refresh();
    return OK;
  }
  const previous = await findDreamMilestones(id);
  if (!previous) return NOT_FOUND;
  const result = await unlessMissing(() =>
    updateDream(id, { ...values, milestones: milestonesFromLines(lines, previous) }),
  );
  refresh();
  return result;
}

/** Coche ou décoche un jalon d'un rêve. */
export async function toggleMilestone(formData: FormData): Promise<void> {
  await requireOwner();
  const parsed = milestoneToggleSchema.safeParse({
    id: field(formData, "id"),
    index: field(formData, "index"),
  });
  if (!parsed.success) return;
  const milestones = await findDreamMilestones(parsed.data.id);
  const milestone = milestones?.[parsed.data.index];
  if (!milestones || !milestone) return;
  milestone.done = !milestone.done;
  await unlessMissing(() => setDreamMilestones(parsed.data.id, milestones));
  refresh();
}

export async function removeDream(formData: FormData): Promise<void> {
  await requireOwner();
  const id = recordId.safeParse(field(formData, "id"));
  if (!id.success) return;
  await unlessMissing(() => deleteDream(id.data));
  refresh();
}

/** Les activités cochées, avec leur note, gardées dans l'ordre du flux déjà enregistré. */
function valueChainFromForm(formData: FormData): ValueChainStep[] {
  const checked = formData.getAll("valueChain");
  const steps = VALUE_CHAIN.filter((key) => checked.includes(key)).map((key) => ({
    key,
    note: field(formData, `note-${key}`).trim().slice(0, 400),
  }));
  return mergeValueChain(field(formData, "valueChainOrder").split(","), steps);
}

/** Ajoute un projet à la boîte, ou modifie celui dont l'identifiant est envoyé. */
export async function saveProject(
  _previous: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  await requireOwner();
  const parsed = projectSchema.safeParse(
    Object.fromEntries(
      Object.keys(projectSchema.def.shape).map((name) => [name, field(formData, name)]),
    ),
  );
  if (!parsed.success) return INVALID;
  const { id, ...values } = parsed.data;
  const data = { ...values, valueChain: valueChainFromForm(formData) };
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
