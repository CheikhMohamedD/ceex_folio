import { ymd } from "@/lib/compass/dates";
import type { Pillar, PostItem, PostLang, PostStatus } from "@/lib/compass/posts";
import { db } from "@/server/db";

/** Le calendrier éditorial LinkedIn de la Boussole. */

export type PostRecord = PostItem & {
  id: string;
  lang: PostLang;
  body: string;
  reactions: number | null;
  comments: number | null;
  followers: number | null;
};

export type PostInput = {
  title: string;
  pillar: Pillar;
  lang: PostLang;
  status: PostStatus;
  date: Date | null;
  body: string;
  impressions: number | null;
  reactions: number | null;
  comments: number | null;
  followers: number | null;
};

export async function listPosts(): Promise<PostRecord[]> {
  const posts = await db().compassPost.findMany({
    orderBy: { createdAt: "asc" },
    omit: { importedId: true, updatedAt: true },
  });
  return posts.map(({ date, lang, ...post }) => ({
    ...post,
    lang: lang === "EN" ? "EN" : "FR",
    date: date ? ymd(date) : null,
  }));
}

export async function createPost(data: PostInput): Promise<void> {
  await db().compassPost.create({ data });
}

export async function updatePost(id: string, data: PostInput): Promise<void> {
  await db().compassPost.update({ where: { id }, data });
}

export async function deletePost(id: string): Promise<void> {
  await db().compassPost.delete({ where: { id } });
}
