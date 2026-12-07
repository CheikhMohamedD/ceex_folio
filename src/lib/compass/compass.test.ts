import { describe, expect, it } from "vitest";
import {
  byScore,
  dreamProgress,
  filterProjects,
  itilProgress,
  mergeValueChain,
  milestonesFrom,
  milestonesFromLines,
  projectFilterFrom,
  projectScore,
  scoreBand,
  valueChainFrom,
} from "./compass";

const project = (
  title: string,
  scores: [number, number, number],
  day: number,
  status = "IDEA",
) => ({
  title,
  feasibilityScore: scores[0],
  impactScore: scores[1],
  revenueScore: scores[2],
  status,
  createdAt: new Date(2026, 9, day),
});

describe("projectScore", () => {
  it("fait la moyenne des trois notes, à un chiffre après la virgule", () => {
    expect(projectScore(project("a", [8, 7, 5], 1))).toBe(6.7);
    expect(projectScore(project("b", [10, 10, 10], 1))).toBe(10);
  });
});

describe("scoreBand", () => {
  it("range en prioritaire, à mûrir et à explorer", () => {
    expect(scoreBand(7)).toBe("high");
    expect(scoreBand(6.9)).toBe("mid");
    expect(scoreBand(4.5)).toBe("mid");
    expect(scoreBand(4.4)).toBe("low");
  });
});

describe("byScore", () => {
  it("met les meilleurs scores en tête, puis le plus ancien, sans modifier la liste", () => {
    const projects = [
      project("bas", [3, 5, 6], 1),
      project("haut", [8, 7, 5], 3),
      project("haut ancien", [8, 7, 5], 2),
    ];
    expect(byScore(projects).map((p) => p.title)).toEqual(["haut ancien", "haut", "bas"]);
    expect(projects[0]?.title).toBe("bas");
  });
});

describe("filterProjects", () => {
  const projects = [
    project("haut", [9, 8, 7], 1),
    project("moyen", [5, 5, 5], 2, "IN_PROGRESS"),
    project("bas", [2, 3, 4], 3),
  ];

  it("filtre par tranche de score, ou garde les projets en cours", () => {
    expect(filterProjects(projects, "high").map((p) => p.title)).toEqual(["haut"]);
    expect(filterProjects(projects, "mid").map((p) => p.title)).toEqual(["moyen"]);
    expect(filterProjects(projects, "low").map((p) => p.title)).toEqual(["bas"]);
    expect(filterProjects(projects, "active").map((p) => p.title)).toEqual(["moyen"]);
    expect(filterProjects(projects, "all")).toHaveLength(3);
  });

  it("revient à « tous » pour un filtre inconnu", () => {
    expect(projectFilterFrom("high")).toBe("high");
    expect(projectFilterFrom("n'importe quoi")).toBe("all");
    expect(projectFilterFrom(undefined)).toBe("all");
  });
});

describe("itilProgress", () => {
  it("compte les champs remplis du cadrage, chaîne de valeur comprise", () => {
    expect(itilProgress({ valueChain: [] })).toBe(0);
    expect(
      itilProgress({
        dimOrga: "Seul",
        dimInfo: "  ",
        svsValue: "Valeur",
        valueChain: [{ key: "plan" }],
      }),
    ).toBe(3);
  });
});

describe("valueChainFrom", () => {
  it("garde les activités connues, sans doublon, dans l'ordre enregistré", () => {
    expect(
      valueChainFrom([
        { key: "engage", note: "Discord" },
        "plan",
        { key: "inconnue", note: "x" },
        { key: "engage", note: "doublon" },
      ]),
    ).toEqual([
      { key: "engage", note: "Discord" },
      { key: "plan", note: "" },
    ]);
    expect(valueChainFrom("pas une liste")).toEqual([]);
  });
});

describe("mergeValueChain", () => {
  it("garde l'ordre du flux pour les activités déjà choisies et ajoute les nouvelles à la suite", () => {
    const checked = [
      { key: "plan", note: "a" },
      { key: "engage", note: "b" },
      { key: "obtain-build", note: "c" },
    ] as const;
    expect(
      mergeValueChain(["engage", "deliver-support", "plan"], checked).map((s) => s.key),
    ).toEqual(["engage", "plan", "obtain-build"]);
  });
});

describe("jalons", () => {
  it("lit les jalons enregistrés, sans texte vide", () => {
    expect(milestonesFrom([{ text: " Lancer ", done: true }, { text: "" }, "Recruter", 3])).toEqual(
      [
        { text: "Lancer", done: true },
        { text: "Recruter", done: false },
      ],
    );
  });

  it("garde la case cochée d'un jalon dont le texte n'a pas changé", () => {
    const previous = [
      { text: "Lancer", done: true },
      { text: "Recruter", done: true },
    ];
    expect(milestonesFromLines("Lancer\n\n  Lever des fonds \r\nRecruter 2", previous)).toEqual([
      { text: "Lancer", done: true },
      { text: "Lever des fonds", done: false },
      { text: "Recruter 2", done: false },
    ]);
  });

  it("calcule la part des jalons atteints", () => {
    expect(dreamProgress([])).toBe(0);
    expect(
      dreamProgress([
        { text: "a", done: true },
        { text: "b", done: false },
        { text: "c", done: false },
      ]),
    ).toBe(33);
  });
});
