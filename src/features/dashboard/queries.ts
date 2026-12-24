import { roadmapProgress } from "@/lib/cheikh/roadmap";
import { requireOwner } from "@/server/owner";
import { listRoadmap } from "@/server/repositories/cheikh.repo";
import { countClientRequestsByStatus } from "@/server/repositories/client-requests.repo";
import { countQuests } from "@/server/repositories/compass-game.repo";
import { activeCompassProject } from "@/server/repositories/compass.repo";

/**
 * Le tableau de bord, rituel du vendredi : où en est la partie, la progression de la
 * feuille de route, les demandes par statut et le projet actif.
 */
export async function getDashboard() {
  const owner = await requireOwner();
  const [tasks, counts, active, quests] = await Promise.all([
    listRoadmap(),
    countClientRequestsByStatus(),
    activeCompassProject(),
    countQuests(),
  ]);
  const received = Object.values(counts).reduce((sum, count) => sum + count, 0);
  return { owner, progress: roadmapProgress(tasks), counts, received, active, quests };
}
