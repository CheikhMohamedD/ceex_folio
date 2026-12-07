import { describe, expect, it } from "vitest";
import {
  CONTENT_PAGES,
  DEFAULT_ENTRIES,
  defaultEntryRows,
  groupEntries,
  planProgress,
  SECTIONS,
} from "./entries";

describe("contenu par défaut", () => {
  it("couvre chaque section, et chaque section appartient à une page", () => {
    const used = new Set(DEFAULT_ENTRIES.map((entry) => entry.section));
    expect([...used].sort()).toEqual([...SECTIONS].sort());
    expect(Object.values(CONTENT_PAGES).flat().sort()).toEqual([...SECTIONS].sort());
  });

  it("reprend les dix cases du plan à 30 jours de l'artefact", () => {
    expect(DEFAULT_ENTRIES.filter((entry) => entry.section === "PLAN_30")).toHaveLength(10);
  });

  it("numérote les entrées dans leur section, de 10 en 10", () => {
    const rows = defaultEntryRows().filter((row) => row.section === "WEAKNESS");
    expect(rows.map((row) => row.position)).toEqual([10, 20, 30, 40, 50]);
    expect(rows.every((row) => row.group === "")).toBe(true);
  });
});

describe("groupEntries", () => {
  it("range par bloc, dans l'ordre de la première entrée de chaque bloc", () => {
    const groups = groupEntries([
      { group: "Soir", position: 30, title: "c" },
      { group: "Matin", position: 20, title: "b" },
      { group: "Matin", position: 10, title: "a" },
      { group: "Soir", position: 25, title: "d" },
    ]);
    expect(groups.map((g) => [g.group, g.entries.map((e) => e.title)])).toEqual([
      ["Matin", ["a", "b"]],
      ["Soir", ["d", "c"]],
    ]);
  });

  it("compte les cases cochées", () => {
    expect(planProgress([{ done: true }, { done: false }])).toEqual({ done: 1, total: 2 });
  });
});
