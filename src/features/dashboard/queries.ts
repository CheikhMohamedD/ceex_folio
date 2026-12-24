import { cache } from "react";
import { roadmapProgress } from "@/lib/cheikh/roadmap";
import { gameProgress } from "@/lib/compass-game/progress";
import { taskStats } from "@/lib/compass/tasks";
import { requireOwner } from "@/server/owner";
import { listRoadmap } from "@/server/repositories/cheikh.repo";
import {
  countClientRequestsByStatus,
  listClientRequests,
} from "@/server/repositories/client-requests.repo";
import { loadGame } from "@/server/repositories/compass-game.repo";
import { listTasks } from "@/server/repositories/compass-tasks.repo";
import { activeCompassProject } from "@/server/repositories/compass.repo";

/** Une même visite lit chaque chose une seule fois, même si l'en-tête et la page la demandent. */
const load = cache(async () => {
  const owner = await requireOwner();
  const [game, counts, tasks, roadmap] = await Promise.all([
    loadGame(),
    countClientRequestsByStatus(),
    listTasks(),
    listRoadmap(),
  ]);
  return { owner, game: gameProgress(game), counts, tasks, roadmap };
});

/** Ce que l'interface montre sur chaque page : le niveau, et ce qui attend. */
export async function getHud() {
  const { owner, game, counts, tasks, roadmap } = await load();
  const { done, total } = roadmapProgress(roadmap);
  return {
    owner: owner.name,
    level: game.level,
    requests: counts.NEW,
    late: taskStats(tasks).late,
    roadmap: total ? Math.round((done / total) * 100) : 0,
  };
}

/** Le tableau de bord : où en est la partie, et ce qui demande ton attention aujourd'hui. */
export async function getDashboard() {
  const { owner, game, counts, tasks, roadmap } = await load();
  const [active, requests] = await Promise.all([
    activeCompassProject(),
    listClientRequests("NEW", 3),
  ]);
  const received = Object.values(counts).reduce((sum, count) => sum + count, 0);
  return { owner, game, counts, received, tasks, roadmap, active, requests };
}
