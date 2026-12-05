import * as z from "zod/mini";
import { recordId } from "@/lib/coulisses/action-result";
import { REQUEST_STATUSES } from "@/lib/contact/status";

/** Changement de statut d'une demande, depuis la boîte des Coulisses. */
export const statusChangeSchema = z.object({ id: recordId, status: z.enum(REQUEST_STATUSES) });
export type StatusChange = z.infer<typeof statusChangeSchema>;
