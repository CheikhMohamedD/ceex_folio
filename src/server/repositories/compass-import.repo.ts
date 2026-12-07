import type { CompassImport } from "@/lib/compass/import";
import { db } from "@/server/db";
import { checkPlanEntries } from "./compass-entries.repo";

export type ImportCounts = {
  dreams: number;
  projects: number;
  tasks: number;
  posts: number;
  checks: number;
};

/**
 * Enregistre un export de l'artefact. Chaque élément est retrouvé par son identifiant
 * d'origine : un nouvel import met à jour ce qui existe, sans doublon. Ce qui n'est
 * qu'aux Coulisses (projet actif, rêve relié) n'est pas touché.
 */
export async function importCompass(data: CompassImport): Promise<ImportCounts> {
  await db().$transaction(
    async (tx) => {
      for (const { importedId, createdAt, ...dream } of data.dreams) {
        await tx.dream.upsert({
          where: { importedId },
          create: { ...dream, importedId, createdAt },
          update: dream,
        });
      }
      for (const { importedId, createdAt, ...project } of data.projects) {
        await tx.compassProject.upsert({
          where: { importedId },
          create: { ...project, importedId, createdAt },
          update: project,
        });
      }
      for (const { importedId, createdAt, ...task } of data.tasks) {
        await tx.compassTask.upsert({
          where: { importedId },
          create: { ...task, importedId, createdAt },
          update: task,
        });
      }
      for (const { importedId, createdAt, ...post } of data.posts) {
        await tx.compassPost.upsert({
          where: { importedId },
          create: { ...post, importedId, createdAt },
          update: post,
        });
      }
    },
    { timeout: 30_000 },
  );
  const checks = await checkPlanEntries(data.checks);
  return {
    dreams: data.dreams.length,
    projects: data.projects.length,
    tasks: data.tasks.length,
    posts: data.posts.length,
    checks,
  };
}
