import { describe, expect, it } from "vitest";
import { gameProgress, levelFor, questXp } from "./progress";
import { questSchema, type QuestDoc } from "./state";

const quest = (doc: Partial<QuestDoc> & { t: string }): QuestDoc =>
  questSchema.parse({ k: "q", d: "maison", s: "r", ...doc });
const DONE = "2026-12-24T10:00:00.000Z";

describe("questXp", () => {
  it("suit la taille d’une quête, l’horizon d’un boss, ou le nombre choisi", () => {
    expect(questXp(quest({ t: "Lampe" }))).toBe(20);
    expect(questXp(quest({ t: "Mur", s: "c" }))).toBe(60);
    expect(questXp(quest({ t: "Maison", k: "b", h: "mt" }))).toBe(800);
    expect(questXp(quest({ t: "Lampe", xp: 0 }))).toBe(0);
  });
});

describe("levelFor", () => {
  it.each([
    [0, 1, "Éveillé", 150],
    [149, 1, "Éveillé", 150],
    [150, 2, "Éveillé", 600],
    [600, 3, "Éclaireur", 1350],
    [18_150, 12, "Fondateur", 21_600],
  ])("%i XP : niveau %i, %s", (xp, level, rank, next) => {
    expect(levelFor(xp)).toMatchObject({ level, rank, next });
  });

  it("mesure le chemin dans le niveau", () => {
    expect(levelFor(75).ratio).toBe(0.5);
    expect(levelFor(150).ratio).toBe(0);
  });
});

describe("gameProgress", () => {
  const quetes = {
    lampe: quest({ t: "Lampe", fait: DONE }),
    mur: quest({ t: "Mur", s: "c", pre: ["lampe"] }),
    toit: quest({ t: "Toit", s: "p", pre: ["mur"] }),
    jardin: quest({ t: "Jardin", quand: "2027-01-02" }),
    maison: quest({ t: "Maison", k: "b", h: "ct", pre: ["lampe"] }),
  };

  it("compte ce qui est acquis et ce qui est disponible", () => {
    expect(gameProgress({ quetes, profil: {} })).toMatchObject({
      total: 5,
      done: 1,
      quests: 1,
      bosses: 0,
      available: 2,
      level: { xp: 20 },
    });
  });

  it("propose la quête suivie, sinon la plus urgente", () => {
    expect(gameProgress({ quetes, profil: { suivi: { id: "toit" } } }).next?.title).toBe("Toit");
    expect(gameProgress({ quetes, profil: { suivi: { id: "lampe" } } }).next?.title).toBe("Jardin");
    expect(gameProgress({ quetes: {}, profil: {} }).next).toBeNull();
  });
});
