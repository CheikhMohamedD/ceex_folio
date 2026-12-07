import type { ContentPage } from "@/lib/compass/entries";
import { CONTENT_PAGES } from "@/lib/compass/entries";
import { requireOwner } from "@/server/owner";
import { listEntries } from "@/server/repositories/compass-entries.repo";
import { listPosts } from "@/server/repositories/compass-posts.repo";
import { listTaskProjects, listTasks } from "@/server/repositories/compass-tasks.repo";
import { listCompassProjects, listDreams } from "@/server/repositories/compass.repo";

/** La Boussole : le propriétaire, ses rêves et sa boîte à projets. */
export async function getCompass() {
  const owner = await requireOwner();
  const [dreams, projects] = await Promise.all([listDreams(), listCompassProjects()]);
  return { owner, dreams, projects };
}

export async function getCompassTasks() {
  const owner = await requireOwner();
  const [tasks, projects] = await Promise.all([listTasks(), listTaskProjects()]);
  return { owner, tasks, projects };
}

export async function getCompassPosts() {
  const owner = await requireOwner();
  const [posts, rules] = await Promise.all([listPosts(), listEntries(CONTENT_PAGES.publications)]);
  return { owner, posts, rules };
}

/** Une page de contenu (agenda, forces, faiblesses, plans) et ses entrées. */
export async function getCompassContent(page: ContentPage) {
  const owner = await requireOwner();
  const entries = await listEntries(CONTENT_PAGES[page]);
  return { owner, entries };
}

export type { CompassProjectRecord, DreamRecord } from "@/server/repositories/compass.repo";
export type { PostRecord } from "@/server/repositories/compass-posts.repo";
export type { TaskRecord } from "@/server/repositories/compass-tasks.repo";
