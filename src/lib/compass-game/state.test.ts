import { describe, expect, it } from "vitest";
import {
  fightSchema,
  gameSchema,
  isProfileKey,
  parseSaveFile,
  profileSchemas,
  questSchema,
  toSaveFile,
} from "./state";

const QUEST = { k: "q", t: "  Ranger l’atelier ", d: "maison", s: "r" };

describe("questSchema", () => {
  it("complète une quête minimale et nettoie son titre", () => {
    expect(questSchema.parse(QUEST)).toEqual({
      k: "q",
      t: "Ranger l’atelier",
      d: "maison",
      s: "r",
      aussi: [],
      xp: null,
      pre: [],
      quand: "",
      note: "",
      prop: false,
      fait: null,
      cree: "",
      gq: [],
    });
  });

  it.each([
    ["un titre vide", { ...QUEST, t: "   " }],
    ["un domaine inconnu", { ...QUEST, d: "jardin" }],
    ["une échéance mal écrite", { ...QUEST, quand: "24/12/2026" }],
    ["des XP négatifs", { ...QUEST, xp: -5 }],
    ["un prérequis qui sort des identifiants", { ...QUEST, pre: ["../profil/core"] }],
    ["une date d’acquisition illisible", { ...QUEST, fait: "hier" }],
  ])("refuse %s", (_label, quest) => {
    expect(questSchema.safeParse(quest).success).toBe(false);
  });
});

describe("fiches et combats", () => {
  it("ne connaît que quatre fiches", () => {
    expect(isProfileKey("core")).toBe(true);
    expect(isProfileKey("__proto__")).toBe(false);
  });

  it("accepte de renommer une partie des domaines seulement", () => {
    expect(profileSchemas.domaines.safeParse({ maison: { n: "Chez moi", s: "" } }).success).toBe(
      true,
    );
    expect(profileSchemas.domaines.safeParse({ jardin: { n: "x", s: "" } }).success).toBe(false);
  });

  it("borne la meilleure part de vie retirée à 100", () => {
    const fight = { n: 1, max: 100, le: "2026-12-24T10:00:00.000Z" };
    expect(fightSchema.safeParse(fight).success).toBe(true);
    expect(fightSchema.safeParse({ ...fight, max: 101 }).success).toBe(false);
  });
});

describe("sauvegarde", () => {
  const state = gameSchema.parse({
    quetes: { "m-1": QUEST, "b-1": { k: "b", t: "Maison prête", d: "maison", h: "ct" } },
    gardiens: { "m-1": [["Est-ce rangé ?", "Commence par un tiroir."]] },
    combats: { "b-1": { n: 2, max: 40, le: "2026-12-24T10:00:00.000Z" } },
    profil: { suivi: { id: "m-1" } },
  });

  it("se relit à l’identique après un aller-retour en JSON", () => {
    const file = JSON.parse(JSON.stringify(toSaveFile(state, new Date("2026-12-24T12:00:00Z"))));
    expect(file).toMatchObject({ app: "la-boussole", version: 1 });
    expect(parseSaveFile(file)).toEqual(state);
  });

  it.each([
    ["rien", null],
    ["un autre fichier", { projects: [], tasks: [] }],
    ["une version inconnue", { app: "la-boussole", version: 2, partie: state }],
    [
      "une quête abîmée",
      { app: "la-boussole", version: 1, partie: { quetes: { a: { k: "q", d: "maison" } } } },
    ],
  ])("refuse %s", (_label, file) => {
    expect(parseSaveFile(file)).toBeNull();
  });
});
