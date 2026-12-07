"use server";

import { refresh } from "next/cache";
import { field, INVALID, OK, recordId, type ActionResult } from "@/lib/coulisses/action-result";
import { requireOwner } from "@/server/owner";
import {
  createTask,
  deleteTask,
  setTaskDone,
  updateTask,
} from "@/server/repositories/compass-tasks.repo";
import { unlessMissing } from "@/server/unless-missing";
import { taskSchema, taskToggleSchema } from "./schema";

/** Ajoute une tâche, ou modifie celle dont l'identifiant est envoyé. */
export async function saveTask(
  _previous: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  await requireOwner();
  const parsed = taskSchema.safeParse(
    Object.fromEntries(
      Object.keys(taskSchema.def.shape).map((name) => [name, field(formData, name)]),
    ),
  );
  if (!parsed.success) return INVALID;
  const { id, ...data } = parsed.data;
  const result = id ? await unlessMissing(() => updateTask(id, data)) : OK;
  if (!id) await createTask(data);
  refresh();
  return result;
}

/** Marque une tâche comme faite, ou la rouvre. */
export async function toggleTask(formData: FormData): Promise<void> {
  await requireOwner();
  const parsed = taskToggleSchema.safeParse({
    id: field(formData, "id"),
    done: field(formData, "done") === "true",
  });
  if (!parsed.success) return;
  await unlessMissing(() => setTaskDone(parsed.data.id, parsed.data.done));
  refresh();
}

export async function removeTask(formData: FormData): Promise<void> {
  await requireOwner();
  const id = recordId.safeParse(field(formData, "id"));
  if (!id.success) return;
  await unlessMissing(() => deleteTask(id.data));
  refresh();
}
