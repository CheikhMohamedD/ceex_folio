import * as z from "zod/mini";
import {
  BUDGET_RANGES,
  CHANNELS,
  DEADLINES,
  LIMITS,
  PROJECT_TYPES,
  type ContactErrorKey,
  type FieldErrors,
  type GuidedField,
} from "./fields";

/**
 * Le schéma d'une demande, validé par la Server Action. Un champ refusé est nommé par une clé
 * (ContactErrorKey), jamais par une phrase.
 */
const text = (max: number) => z.string().check(z.trim(), z.maxLength(max, "tooLong"));
const required = (max: number) => text(max).check(z.minLength(1, "required"));
/** Champ facultatif : une chaîne vide devient undefined. */
const optional = (max: number) =>
  z.pipe(
    text(max),
    z.transform((value) => value || undefined),
  );
const choice = <T extends readonly [string, ...string[]]>(values: T) =>
  z.enum(values, { error: "choice" });

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const whatsappPattern = /^\+?[\d\s().-]+$/;
const digitCount = (value: string) => value.replace(/\D/g, "").length;

const contactFields = {
  name: required(LIMITS.name),
  email: optional(LIMITS.email).check(
    z.refine((value) => !value || emailPattern.test(value), "email"),
  ),
  whatsapp: optional(LIMITS.whatsapp).check(
    z.refine(
      (value) =>
        !value ||
        (whatsappPattern.test(value) && digitCount(value) >= 8 && digitCount(value) <= 15),
      "whatsapp",
    ),
  ),
};

/**
 * Un moyen de répondre au moins : l'email, le numéro WhatsApp, ou la messagerie par où le
 * brief est parti. Vérifié même quand d'autres champs sont en erreur, pour tout signaler.
 */
function requireContact<T extends { email?: string; whatsapp?: string; via?: string }>() {
  return z.refine<T>((value) => Boolean(value.email || value.whatsapp || value.via), {
    message: "contactRequired",
    path: ["email"],
    when: (payload) => typeof payload.value === "object" && payload.value !== null,
  });
}

export const guidedRequestSchema = z
  .object({
    projectType: choice(PROJECT_TYPES),
    goal: required(LIMITS.goal),
    problem: optional(LIMITS.problem),
    audience: required(LIMITS.audience),
    context: optional(LIMITS.context),
    constraints: optional(LIMITS.constraints),
    budgetRange: choice(BUDGET_RANGES),
    deadline: choice(DEADLINES),
    successCriterion: optional(LIMITS.successCriterion),
    ...contactFields,
    via: z.pipe(
      z.union([choice(CHANNELS), z.literal("")]),
      z.transform((value) => value || undefined),
    ),
  })
  .check(requireContact());

export type GuidedRequest = z.output<typeof guidedRequestSchema>;

// Vérifié à la compilation : chaque schéma couvre exactement les champs de fields.ts.
type Exactly<A, B> = [A] extends [B] ? ([B] extends [A] ? true : false) : false;
type Assert<T extends true> = T;
export type GuidedFieldsMatch = Assert<
  Exactly<keyof z.input<typeof guidedRequestSchema>, GuidedField>
>;

/** Première erreur de chaque champ, telle que les formulaires l'affichent. */
export function fieldErrors<Field extends string>(error: z.core.$ZodError): FieldErrors<Field> {
  const errors: FieldErrors<Field> = {};
  for (const issue of error.issues) {
    const field = issue.path[0];
    if (typeof field === "string" && !(field in errors)) {
      errors[field as Field] = issue.message as ContactErrorKey;
    }
  }
  return errors;
}
