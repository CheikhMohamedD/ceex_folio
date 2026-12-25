import { describe, expect, it } from "vitest";
import { formValues, GUIDED_FIELDS, type GuidedField } from "./fields";
import { fieldErrors, guidedRequestSchema } from "./schema";

const guided = {
  projectType: "site",
  goal: "Une boutique en ligne pour vendre nos tissus et livrer à Dakar.",
  problem: "",
  audience: "Nos clientes, surtout sur téléphone.",
  context: "",
  constraints: "",
  budgetRange: "500k-2m",
  deadline: "quarter",
  successCriterion: "",
  name: "Awa Ndiaye",
  email: "",
  whatsapp: "+221 77 123 45 67",
  via: "",
};

function errorsOf<Field extends string>(
  result: { success: true } | { success: false; error: Parameters<typeof fieldErrors>[0] },
) {
  return result.success ? {} : fieldErrors<Field>(result.error);
}

describe("parcours guidé", () => {
  it("accepte les réponses des neuf étapes", () => {
    const result = guidedRequestSchema.safeParse(guided);
    expect(result.success).toBe(true);
    expect(result.data?.problem).toBeUndefined();
  });

  it("refuse un choix hors liste et signale les réponses obligatoires", () => {
    const result = guidedRequestSchema.safeParse({
      ...guided,
      projectType: "",
      budgetRange: "beaucoup",
      goal: "",
    });
    expect(errorsOf<GuidedField>(result)).toEqual({
      projectType: "choice",
      budgetRange: "choice",
      goal: "required",
    });
  });

  it("exige un nom et un moyen de répondre", () => {
    const result = guidedRequestSchema.safeParse({ ...guided, name: " ", whatsapp: "" });
    expect(errorsOf<GuidedField>(result)).toEqual({ name: "required", email: "contactRequired" });
  });

  it("se passe d'adresse quand le brief est parti par WhatsApp ou par email", () => {
    for (const via of ["whatsapp", "email"]) {
      const result = guidedRequestSchema.safeParse({ ...guided, whatsapp: "", via });
      expect(result.data?.via).toBe(via);
    }
    const other = guidedRequestSchema.safeParse({ ...guided, whatsapp: "", via: "pigeon" });
    expect(other.success).toBe(false);
  });

  it("refuse un email ou un numéro mal formés", () => {
    const result = guidedRequestSchema.safeParse({ ...guided, email: "awa@", whatsapp: "77 12" });
    expect(errorsOf<GuidedField>(result)).toEqual({ email: "email", whatsapp: "whatsapp" });
  });

  it("borne chaque champ à la longueur de sa colonne", () => {
    const result = guidedRequestSchema.safeParse({ ...guided, goal: "a".repeat(601) });
    expect(errorsOf<GuidedField>(result)).toEqual({ goal: "tooLong" });
  });
});

describe("formValues", () => {
  it("rend une chaîne pour chaque champ, vide quand il manque", () => {
    const data = new FormData();
    data.set("name", "Awa");
    const values = formValues(data, GUIDED_FIELDS);
    expect(values.name).toBe("Awa");
    expect(values.goal).toBe("");
    expect(Object.keys(values)).toHaveLength(GUIDED_FIELDS.length);
  });
});
