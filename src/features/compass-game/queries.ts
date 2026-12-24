import { requireOwner } from "@/server/owner";
import { loadGame } from "@/server/repositories/compass-game.repo";

/** Toute la partie, pour le propriétaire. */
export async function getGame() {
  await requireOwner();
  return loadGame();
}
