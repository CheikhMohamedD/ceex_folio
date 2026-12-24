"use server";

import { refresh } from "next/cache";
import { field, INVALID, type ActionResult } from "@/lib/coulisses/action-result";
import { requireOwner } from "@/server/owner";
import { setClientRequestStatus } from "@/server/repositories/client-requests.repo";
import { unlessMissing } from "@/server/unless-missing";
import { statusChangeSchema } from "./schema";

/** Fait avancer une demande dans son cycle : nouvelle, qualifiée, en discussion, gagnée, perdue. */
export async function changeRequestStatus(
  _previous: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  await requireOwner();
  const parsed = statusChangeSchema.safeParse({
    id: field(formData, "id"),
    status: field(formData, "status"),
  });
  if (!parsed.success) return INVALID;
  const result = await unlessMissing(() =>
    setClientRequestStatus(parsed.data.id, parsed.data.status),
  );
  refresh();
  return result;
}

/** L'étape suivante, en un clic depuis la fiche. */
export async function moveRequest(formData: FormData): Promise<void> {
  await changeRequestStatus(null, formData);
}
