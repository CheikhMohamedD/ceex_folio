import type { GameState, QuestDoc } from "./state";

/**
 * Où en est la partie, vu des autres pages des Coulisses. Les mêmes règles que le moteur de
 * La Boussole (engine/game.js et engine/data.js) : XP par taille ou par horizon, niveau en
 * racine carrée, et une quête n'est disponible qu'une fois ses prérequis acquis.
 */
const SIZE_XP: Record<string, number> = { r: 20, c: 60, p: 150 };
const HORIZON_XP: Record<string, number> = { ct: 300, mt: 800, lt: 2000 };
const LEVEL_STEP = 150;

/** Les rangs du héros, et le niveau où chacun commence. */
export const RANKS = [
  { level: 1, name: "Éveillé" },
  { level: 3, name: "Éclaireur" },
  { level: 5, name: "Bâtisseur" },
  { level: 8, name: "Architecte" },
  { level: 12, name: "Fondateur" },
] as const;

export const questXp = (quest: Pick<QuestDoc, "k" | "s" | "h" | "xp">): number =>
  quest.xp ??
  (quest.k === "b" ? (HORIZON_XP[quest.h ?? "ct"] ?? 0) : (SIZE_XP[quest.s ?? "r"] ?? 0));

export type Level = { level: number; rank: string; xp: number; next: number; ratio: number };

export function levelFor(xp: number): Level {
  const level = 1 + Math.floor(Math.sqrt(xp / LEVEL_STEP));
  const from = (level - 1) ** 2 * LEVEL_STEP;
  const next = level ** 2 * LEVEL_STEP;
  const rank = RANKS.findLast((entry) => level >= entry.level)?.name ?? RANKS[0].name;
  return { level, rank, xp, next, ratio: (xp - from) / (next - from) };
}

export type NextQuest = { id: string; title: string; domain: string; due: string; xp: number };
export type GameProgress = {
  level: Level;
  /** Quêtes et boss confondus. */
  total: number;
  done: number;
  quests: number;
  bosses: number;
  available: number;
  /** La quête suivie, sinon la première à faire. */
  next: NextQuest | null;
};

export function gameProgress(game: Pick<GameState, "quetes" | "profil">): GameProgress {
  const all = Object.entries(game.quetes).map(([id, quest]) => ({ id, ...quest }));
  const byId = new Map(all.map((quest) => [quest.id, quest]));
  const done = all.filter((quest) => quest.fait);
  const available = all
    .filter(
      (quest) =>
        quest.k !== "b" &&
        !quest.fait &&
        quest.pre.every((id) => !byId.has(id) || byId.get(id)?.fait),
    )
    .sort(
      (a, b) =>
        (a.quand || "9999").localeCompare(b.quand || "9999") || questXp(a) - questXp(b) || 0,
    );
  const followed = byId.get(String(game.profil.suivi?.id ?? ""));
  const next = followed && !followed.fait ? followed : available[0];
  return {
    level: levelFor(done.reduce((sum, quest) => sum + questXp(quest), 0)),
    total: all.length,
    done: done.length,
    quests: done.filter((quest) => quest.k !== "b").length,
    bosses: done.filter((quest) => quest.k === "b").length,
    available: available.length,
    next: next
      ? { id: next.id, title: next.t, domain: next.d, due: next.quand, xp: questXp(next) }
      : null,
  };
}
