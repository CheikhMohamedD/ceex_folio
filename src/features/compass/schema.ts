import * as z from "zod/mini";
import { HORIZONS, ITIL_STEPS, SCORE_MAX, SCORE_MIN } from "@/lib/compass/compass";
import { intBetween, optionalText, recordId, text } from "@/lib/coulisses/action-result";

/** Un rêve : un titre, ce qu'il change (facultatif), un horizon. */
export const dreamSchema = z.object({
  title: text(120),
  description: optionalText(1000),
  horizon: z.enum(HORIZONS),
});
export type DreamInput = z.infer<typeof dreamSchema>;

/** Champ facultatif d'un identifiant : vide pour « aucun ». */
export const optionalIdSchema = z
  .pipe(
    z.string(),
    z.transform((value) => value || null),
  )
  .check(z.refine((value) => value === null || recordId.safeParse(value).success));

/** Un projet de la boîte : sans identifiant, il est créé ; avec, il est modifié. */
export const projectSchema = z.object({
  id: optionalIdSchema,
  title: text(120),
  feasibilityScore: intBetween(SCORE_MIN, SCORE_MAX),
  impactScore: intBetween(SCORE_MIN, SCORE_MAX),
  itilStep: intBetween(1, ITIL_STEPS),
  dreamId: optionalIdSchema,
});
export type ProjectInput = z.infer<typeof projectSchema>;
