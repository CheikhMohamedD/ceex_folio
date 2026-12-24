import type { ProjectType } from "@/features/contact/fields";
import {
  GUIDED_FIELDS,
  GUIDED_STEPS,
  type GuidedField,
  type GuidedStepId,
} from "@/features/contact/fields";
import type { Outfit } from "@/content/craft-slugs";
import type { StrikeKind } from "./stage";

/** Ce que chaque question demande au combat. */
type StepRules = {
  id: GuidedStepId;
  /** Longueur sous laquelle le flou riposte ; absente pour les choix et le contact. */
  least?: number;
  /** On peut passer son tour. */
  optional?: boolean;
  strike: StrikeKind;
};

export const JOURNEY: readonly StepRules[] = [
  { id: "type", strike: "combo" },
  { id: "goal", least: 30, strike: "heavy" },
  { id: "audience", least: 14, strike: "combo" },
  { id: "context", least: 16, optional: true, strike: "heavy" },
  { id: "constraints", least: 10, optional: true, strike: "combo" },
  { id: "budget", strike: "combo" },
  { id: "deadline", strike: "combo" },
  { id: "success", least: 14, optional: true, strike: "heavy" },
  { id: "contact", strike: "final" },
];
export const RECAP = JOURNEY.length;

/** La tenue de chaque type de projet ; aucune tant que le projet reste à définir. */
export const OUTFIT_OF: Record<ProjectType, Outfit | ""> = {
  site: "full",
  tool: "full",
  mobile: "mobile",
  identity: "graphic",
  motion: "motion",
  interactive: "code",
  devops: "devops",
  advice: "director",
  unknown: "",
};

export type Answers = Record<GuidedField, string>;
export type Draft = { answers: Answers; vague: GuidedStepId[] };

export const EMPTY: Answers = Object.fromEntries(
  GUIDED_FIELDS.map((field) => [field, ""]),
) as Answers;

export const DRAFT_KEY = "brief";

const fieldsOf = (id: GuidedStepId): readonly GuidedField[] =>
  GUIDED_STEPS.find((step) => step.id === id)!.fields;

export function answered(id: GuidedStepId, answers: Answers): boolean {
  if (id === "contact") return Boolean(answers.name && (answers.email || answers.whatsapp));
  return Boolean(answers[fieldsOf(id)[0]!]);
}

/** Flou restant, de 0 à 100 : une réponse vague n'en lève que la moitié. */
export function fogLeft({ answers, vague }: Draft): number {
  const left = JOURNEY.reduce((sum, { id }) => {
    if (!answered(id, answers)) return sum + 1;
    return sum + (vague.includes(id) ? 0.5 : 0);
  }, 0);
  return (left * 100) / JOURNEY.length;
}

/** La première question sans réponse, ou le récapitulatif. */
export function firstOpen(answers: Answers): number {
  const index = JOURNEY.findIndex(({ id }) => !answered(id, answers));
  return index < 0 ? RECAP : index;
}

/** Relit un brouillon gardé sur l'appareil, en ne gardant que ce qui est attendu. */
export function parseDraft(value: unknown): Draft {
  const source = (value ?? {}) as { answers?: Partial<Answers>; vague?: unknown };
  const answers = { ...EMPTY };
  for (const field of GUIDED_FIELDS) {
    const text = source.answers?.[field];
    if (typeof text === "string") answers[field] = text.slice(0, 600);
  }
  const vague = Array.isArray(source.vague)
    ? JOURNEY.map((step) => step.id).filter((id) => (source.vague as unknown[]).includes(id))
    : [];
  return { answers, vague };
}
