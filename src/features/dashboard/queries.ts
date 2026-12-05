import { roadmapProgress } from "@/lib/cheikh/roadmap";
import { requireOwner } from "@/server/owner";
import { listRoadmap } from "@/server/repositories/cheikh.repo";
import { countClientRequestsByStatus } from "@/server/repositories/client-requests.repo";
import { activeCompassProject } from "@/server/repositories/compass.repo";

/**
 * Le tableau de bord, rituel du vendredi : la progression de la feuille de route, les
 * demandes par statut et le projet actif de la Boussole.
 */
export async function getDashboard() {
  const owner = await requireOwner();
  const [tasks, counts, active] = await Promise.all([
    listRoadmap(),
    countClientRequestsByStatus(),
    activeCompassProject(),
  ]);
  const received = Object.values(counts).reduce((sum, count) => sum + count, 0);
  return { owner, progress: roadmapProgress(tasks), counts, received, active };
}
