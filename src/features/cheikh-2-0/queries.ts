import { requireOwner } from "@/server/owner";
import { listFramingSheets, listRoadmap } from "@/server/repositories/cheikh.repo";

/** La page Cheikh 2.0 : le propriétaire, la feuille de route et l'historique des fiches. */
export async function getCheikh() {
  const owner = await requireOwner();
  const [tasks, sheets] = await Promise.all([listRoadmap(), listFramingSheets()]);
  return { owner, tasks, sheets };
}
