import { NOT_FOUND, OK, type ActionResult } from "@/lib/coulisses/action-result";

/**
 * Une écriture sur une ligne disparue entre-temps (erreur P2025 de Prisma) n'est pas une
 * panne : l'action répond « introuvable ». Toute autre erreur remonte.
 */
export async function unlessMissing(write: () => Promise<unknown>): Promise<ActionResult> {
  try {
    await write();
    return OK;
  } catch (error) {
    if (typeof error === "object" && error !== null && "code" in error && error.code === "P2025") {
      return NOT_FOUND;
    }
    throw error;
  }
}
