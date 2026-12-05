import { requireOwner } from "@/server/owner";
import { listCompassProjects, listDreams } from "@/server/repositories/compass.repo";

/** La Boussole : le propriétaire, ses rêves et sa boîte à projets. */
export async function getCompass() {
  const owner = await requireOwner();
  const [dreams, projects] = await Promise.all([listDreams(), listCompassProjects()]);
  return { owner, dreams, projects };
}
