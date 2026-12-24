import { describe, expect, it } from "vitest";
import { GUIDED_STEPS, PROJECT_TYPES } from "@/features/contact/fields";
import { EMPTY, firstOpen, fogLeft, JOURNEY, OUTFIT_OF, parseDraft, RECAP } from "./journey";

const full = {
  ...EMPTY,
  projectType: "mobile",
  goal: "Confirmer une course sans réseau, pour arrêter les litiges.",
  audience: "Douze livreurs",
  context: "Sur téléphone, dans la rue",
  constraints: "Garder notre base",
  budgetRange: "500k-2m",
  deadline: "quarter",
  successCriterion: "Moins de deux litiges par semaine",
  name: "Awa Ndiaye",
  whatsapp: "+221 77 123 45 67",
};

describe("le parcours du combat", () => {
  it("suit les neuf questions du formulaire, dans le même ordre", () => {
    expect(JOURNEY.map((step) => step.id)).toEqual(GUIDED_STEPS.map((step) => step.id));
  });

  it("donne une tenue à chaque type de projet", () => {
    expect(Object.keys(OUTFIT_OF).sort()).toEqual([...PROJECT_TYPES].sort());
  });

  it("lève le flou réponse après réponse, à moitié si elle est vague", () => {
    expect(fogLeft({ answers: EMPTY, vague: [] })).toBe(100);
    expect(fogLeft({ answers: full, vague: [] })).toBe(0);
    expect(fogLeft({ answers: full, vague: ["goal"] })).toBeCloseTo(50 / 9);
  });

  it("reprend à la première question sans réponse", () => {
    expect(firstOpen(EMPTY)).toBe(0);
    expect(firstOpen({ ...full, audience: "" })).toBe(2);
    expect(firstOpen(full)).toBe(RECAP);
    expect(firstOpen({ ...full, whatsapp: "" })).toBe(8);
  });

  it("ne garde d'un brouillon que ce qui est attendu", () => {
    const draft = parseDraft({ answers: { goal: "x", pirate: "y" }, vague: ["goal", "autre"] });
    expect(draft.answers.goal).toBe("x");
    expect(draft.answers).not.toHaveProperty("pirate");
    expect(draft.vague).toEqual(["goal"]);
    expect(parseDraft("abîmé")).toEqual({ answers: EMPTY, vague: [] });
  });
});
