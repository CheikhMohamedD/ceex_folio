"use server";

import { refresh } from "next/cache";
import { field, INVALID, OK, recordId, type ActionResult } from "@/lib/coulisses/action-result";
import { requireOwner } from "@/server/owner";
import { createPost, deletePost, updatePost } from "@/server/repositories/compass-posts.repo";
import { unlessMissing } from "@/server/unless-missing";
import { postSchema } from "./schema";

const POST_FIELDS = [
  "id",
  "title",
  "pillar",
  "lang",
  "status",
  "date",
  "body",
  "impressions",
  "reactions",
  "comments",
  "followers",
] as const;

/** Ajoute un post au calendrier, ou modifie celui dont l'identifiant est envoyé. */
export async function savePost(
  _previous: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  await requireOwner();
  const parsed = postSchema.safeParse(
    Object.fromEntries(POST_FIELDS.map((name) => [name, field(formData, name)])),
  );
  if (!parsed.success) return INVALID;
  const { id, ...data } = parsed.data;
  const result = id ? await unlessMissing(() => updatePost(id, data)) : OK;
  if (!id) await createPost(data);
  refresh();
  return result;
}

export async function removePost(formData: FormData): Promise<void> {
  await requireOwner();
  const id = recordId.safeParse(field(formData, "id"));
  if (!id.success) return;
  await unlessMissing(() => deletePost(id.data));
  refresh();
}
