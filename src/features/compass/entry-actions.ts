"use server";

import { refresh } from "next/cache";
import { field, INVALID, OK, recordId, type ActionResult } from "@/lib/coulisses/action-result";
import { requireOwner } from "@/server/owner";
import {
  createEntry,
  deleteEntry,
  moveEntry,
  setEntryDone,
  updateEntry,
} from "@/server/repositories/compass-entries.repo";
import { unlessMissing } from "@/server/unless-missing";
import { entryMoveSchema, entrySchema, entryToggleSchema } from "./schema";

/** Ajoute une entrée au contenu de la Boussole, ou modifie celle dont l'identifiant est envoyé. */
export async function saveEntry(
  _previous: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  await requireOwner();
  const parsed = entrySchema.safeParse({
    id: field(formData, "id"),
    section: field(formData, "section"),
    group: field(formData, "group"),
    label: field(formData, "label"),
    title: field(formData, "title"),
    body: field(formData, "body"),
    extra: field(formData, "extra"),
    tone: field(formData, "tone") || "NONE",
  });
  if (!parsed.success) return INVALID;
  const { id, section, ...data } = parsed.data;
  const result = id ? await unlessMissing(() => updateEntry(id, data)) : OK;
  if (!id) await createEntry(section, data);
  refresh();
  return result;
}

/** Monte ou descend une entrée dans son bloc. */
export async function moveCompassEntry(formData: FormData): Promise<void> {
  await requireOwner();
  const parsed = entryMoveSchema.safeParse({
    id: field(formData, "id"),
    direction: field(formData, "direction"),
  });
  if (!parsed.success) return;
  await unlessMissing(() => moveEntry(parsed.data.id, parsed.data.direction));
  refresh();
}

/** Coche ou décoche une case du plan à 30 jours. */
export async function toggleCompassEntry(formData: FormData): Promise<void> {
  await requireOwner();
  const parsed = entryToggleSchema.safeParse({
    id: field(formData, "id"),
    done: field(formData, "done") === "true",
  });
  if (!parsed.success) return;
  await unlessMissing(() => setEntryDone(parsed.data.id, parsed.data.done));
  refresh();
}

export async function removeCompassEntry(formData: FormData): Promise<void> {
  await requireOwner();
  const id = recordId.safeParse(field(formData, "id"));
  if (!id.success) return;
  await unlessMissing(() => deleteEntry(id.data));
  refresh();
}
