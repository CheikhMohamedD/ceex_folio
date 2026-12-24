import type { ContentPage } from "@/lib/compass/entries";
import { CONTENT_PAGES } from "@/lib/compass/entries";
import { requireOwner } from "@/server/owner";
import { listEntries } from "@/server/repositories/compass-entries.repo";
import { countNotebooks } from "@/server/repositories/compass-notebooks.repo";
import { listPosts } from "@/server/repositories/compass-posts.repo";
import { listTaskProjects, listTasks } from "@/server/repositories/compass-tasks.repo";
import { listCompassProjects, listDreams } from "@/server/repositories/compass.repo";

/** Les rêves et la boîte à projets : chacun a besoin de l'autre pour ses liens. */
export async function getCompass() {
  await requireOwner();
  const [dreams, projects] = await Promise.all([listDreams(), listCompassProjects()]);
  return { dreams, projects };
}

/** Ce que contient chaque carnet, pour les chapitres. */
export async function getNotebooks() {
  await requireOwner();
  const [counts, tasks] = await Promise.all([countNotebooks(), listTasks()]);
  return { counts, tasks };
}

export async function getCompassTasks() {
  await requireOwner();
  const [tasks, projects] = await Promise.all([listTasks(), listTaskProjects()]);
  return { tasks, projects };
}

export async function getCompassPosts() {
  await requireOwner();
  const [posts, rules] = await Promise.all([listPosts(), listEntries(CONTENT_PAGES.publications)]);
  return { posts, rules };
}

/** Une page de contenu (agenda, forces, faiblesses, plans) et ses entrées. */
export async function getCompassContent(page: ContentPage) {
  await requireOwner();
  const entries = await listEntries(CONTENT_PAGES[page]);
  return { entries };
}

export type { CompassProjectRecord, DreamRecord } from "@/server/repositories/compass.repo";
export type { PostRecord } from "@/server/repositories/compass-posts.repo";
export type { TaskRecord } from "@/server/repositories/compass-tasks.repo";
