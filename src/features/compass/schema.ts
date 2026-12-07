import * as z from "zod/mini";
import {
  CATEGORIES,
  HORIZONS,
  PROJECT_STATUSES,
  SCORE_MAX,
  SCORE_MIN,
} from "@/lib/compass/compass";
import { parseYmd } from "@/lib/compass/dates";
import { SECTIONS, TONES } from "@/lib/compass/entries";
import { MAX_POST_LENGTH, PILLARS, POST_LANGS, POST_STATUSES } from "@/lib/compass/posts";
import { TASK_HORIZONS, TASK_STATUSES } from "@/lib/compass/tasks";
import { intBetween, optionalText, recordId, text } from "@/lib/coulisses/action-result";

/** Champ facultatif d'un identifiant : vide pour « aucun ». */
export const optionalIdSchema = z
  .pipe(
    z.string(),
    z.transform((value) => value || null),
  )
  .check(z.refine((value) => value === null || recordId.safeParse(value).success));

/** Date « AAAA-MM-JJ » facultative : vide pour « aucune ». */
const optionalDate = z.pipe(
  z.string().check(z.refine((value) => value === "" || parseYmd(value) !== null)),
  z.transform((value) => (value ? parseYmd(value) : null)),
);

/** Entier facultatif et positif (résultats d'un post) : vide pour « non saisi ». */
const optionalCount = z.pipe(
  z.string().check(z.trim(), z.regex(/^\d{0,9}$/)),
  z.transform((value) => (value ? Number(value) : null)),
);

/** Liste à choix facultative : vide pour « à préciser ». */
const optionalChoice = <const T extends readonly [string, ...string[]]>(values: T) =>
  z.pipe(
    z.string().check(z.refine((value) => value === "" || values.includes(value))),
    z.transform((value) => (value ? (value as T[number]) : null)),
  );

/** Un rêve : sans identifiant, il est créé ; avec, il est modifié. Un jalon par ligne. */
export const dreamSchema = z.object({
  id: optionalIdSchema,
  title: text(160),
  why: optionalText(2000),
  horizon: z.enum(HORIZONS),
  obstacle: optionalText(2000),
  firstStep: optionalText(600),
  milestones: z.string().check(z.maxLength(6000)),
});
export type DreamInput = z.infer<typeof dreamSchema>;

/** Un jalon d'un rêve, coché ou décoché. */
export const milestoneToggleSchema = z.object({ id: recordId, index: intBetween(0, 19) });

/** Un projet de la boîte, cadré avec ITIL 4. */
export const projectSchema = z.object({
  id: optionalIdSchema,
  title: text(160),
  description: optionalText(2000),
  target: optionalText(600),
  category: z.enum(CATEGORIES),
  metric: optionalText(400),
  status: z.enum(PROJECT_STATUSES),
  notes: optionalText(6000),
  dimOrga: optionalText(2000),
  dimInfo: optionalText(2000),
  dimPartners: optionalText(2000),
  dimFlux: optionalText(2000),
  svsDemand: optionalText(2000),
  svsValue: optionalText(2000),
  feasibilityScore: intBetween(SCORE_MIN, SCORE_MAX),
  impactScore: intBetween(SCORE_MIN, SCORE_MAX),
  revenueScore: intBetween(SCORE_MIN, SCORE_MAX),
  dreamId: optionalIdSchema,
});
export type ProjectInput = z.infer<typeof projectSchema>;

/** Une tâche : horizon et échéance facultatifs, importance de 1 (critique) à 4 (basse). */
export const taskSchema = z.object({
  id: optionalIdSchema,
  title: text(200),
  notes: optionalText(2000),
  horizon: optionalChoice(TASK_HORIZONS),
  importance: intBetween(1, 4),
  due: optionalDate,
  status: z.enum(TASK_STATUSES),
  project: optionalText(80),
});

/** Une tâche cochée ou rouverte. */
export const taskToggleSchema = z.object({ id: recordId, done: z.boolean() });

/** Un post : programmé ou publié, il lui faut une date. */
export const postSchema = z
  .object({
    id: optionalIdSchema,
    title: text(200),
    pillar: z.enum(PILLARS),
    lang: z.enum(POST_LANGS),
    status: z.enum(POST_STATUSES),
    date: optionalDate,
    body: z.string().check(z.maxLength(MAX_POST_LENGTH)),
    impressions: optionalCount,
    reactions: optionalCount,
    comments: optionalCount,
    followers: optionalCount,
  })
  .check(
    z.refine(
      (post) => post.date !== null || (post.status !== "SCHEDULED" && post.status !== "PUBLISHED"),
    ),
  );

/** Une entrée du contenu de la Boussole. */
export const entrySchema = z.object({
  id: optionalIdSchema,
  section: z.enum(SECTIONS),
  group: z.pipe(
    z.string().check(z.trim(), z.maxLength(120)),
    z.transform((value) => value),
  ),
  label: optionalText(60),
  title: text(400),
  body: optionalText(2000),
  extra: optionalText(1000),
  tone: z.enum(TONES),
});

export const entryMoveSchema = z.object({ id: recordId, direction: z.enum(["up", "down"]) });
export const entryToggleSchema = z.object({ id: recordId, done: z.boolean() });
