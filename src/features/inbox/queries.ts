import type { RequestStatus } from "@/lib/contact/status";
import { requireOwner } from "@/server/owner";
import {
  countClientRequestsByStatus,
  listClientRequests,
} from "@/server/repositories/client-requests.repo";

/** Au plus autant de demandes affichées d'un coup. */
export const INBOX_LIMIT = 200;

/** La boîte des demandes : le propriétaire, les demandes (filtrées ou non) et les comptes par statut. */
export async function getInbox(status?: RequestStatus) {
  const owner = await requireOwner();
  const [requests, counts] = await Promise.all([
    listClientRequests(status, INBOX_LIMIT),
    countClientRequestsByStatus(),
  ]);
  return { owner, requests, counts };
}
