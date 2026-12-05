import * as z from "zod/mini";
import { optionalText, recordId, text } from "@/lib/coulisses/action-result";
import { GATE_QUESTIONS } from "@/lib/cheikh/gate";

/** Une tâche de la feuille de route, cochée ou décochée. */
export const roadmapToggleSchema = z.object({ id: recordId, done: z.boolean() });

/**
 * Une fiche de cadrage à l'export : les six champs sont obligatoires, comme dans l'outil
 * d'origine ; le nom de l'idée est facultatif ; quatre réponses au sas (oui, non, ou rien).
 */
export const framingSheetSchema = z.object({
  goal: text(600),
  problem: text(600),
  audience: text(400),
  context: text(400),
  constraints: text(400),
  successCriterion: text(400),
  gateName: optionalText(80),
  gateAnswers: z.array(z.nullable(z.boolean())).check(z.length(GATE_QUESTIONS)),
});
export type FramingSheetInput = z.infer<typeof framingSheetSchema>;
