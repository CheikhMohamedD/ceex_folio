import type { Section } from "@/lib/compass/entries";
import { db } from "@/server/db";

export type NotebookCounts = {
  projects: number;
  dreams: number;
  posts: number;
  published: number;
  /** Entrées par section : agenda, forces, faiblesses, plans. */
  sections: Partial<Record<Section, number>>;
};

/** Ce que contient chaque carnet, pour les chapitres. */
export async function countNotebooks(): Promise<NotebookCounts> {
  const [projects, dreams, posts, published, sections] = await Promise.all([
    db().compassProject.count(),
    db().dream.count(),
    db().compassPost.count(),
    db().compassPost.count({ where: { status: "PUBLISHED" } }),
    db().compassEntry.groupBy({ by: ["section"], _count: { _all: true } }),
  ]);
  return {
    projects,
    dreams,
    posts,
    published,
    sections: Object.fromEntries(sections.map((row) => [row.section, row._count._all])),
  };
}
