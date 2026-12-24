import {
  guardianSchema,
  isProfileKey,
  profileSchemas,
  questSchema,
  type FightDoc,
  type GameState,
  type ProfileDocs,
  type ProfileKey,
  type QuestDoc,
} from "@/lib/compass-game/state";
import type { CompassQuest, Prisma } from "@/generated/prisma/client";
import { db } from "@/server/db";

/** Le jeu de la Boussole : traduit les documents du moteur en colonnes, et retour. */

const KIND = { q: "QUEST", b: "BOSS" } as const;
const SIZE = { r: "QUICK", c: "MEDIUM", p: "PROJECT" } as const;
const HORIZON = { ct: "SHORT", mt: "MEDIUM", lt: "LONG" } as const;

const keyOf = <K extends string, V>(table: Record<K, V>, value: V): K | undefined =>
  (Object.keys(table) as K[]).find((key) => table[key] === value);

function toRow(doc: QuestDoc) {
  const boss = doc.k === "b";
  return {
    kind: KIND[doc.k],
    title: doc.t,
    domain: doc.d,
    otherDomains: doc.aussi,
    size: boss ? null : SIZE[doc.s ?? "r"],
    horizon: boss ? HORIZON[doc.h ?? "ct"] : null,
    xp: doc.xp,
    requires: doc.pre,
    due: doc.quand ? new Date(`${doc.quand}T00:00:00Z`) : null,
    note: doc.note,
    proposed: doc.prop,
    answers: doc.gq,
    doneAt: doc.fait ? new Date(doc.fait) : null,
    ...(doc.cree ? { createdAt: new Date(doc.cree) } : {}),
  };
}

function toDoc(row: CompassQuest): QuestDoc {
  return questSchema.parse({
    k: keyOf(KIND, row.kind),
    t: row.title,
    d: row.domain,
    aussi: row.otherDomains,
    ...(row.size ? { s: keyOf(SIZE, row.size) } : {}),
    ...(row.horizon ? { h: keyOf(HORIZON, row.horizon) } : {}),
    xp: row.xp,
    pre: row.requires,
    quand: row.due ? row.due.toISOString().slice(0, 10) : "",
    note: row.note,
    prop: row.proposed,
    gq: row.answers,
    fait: row.doneAt?.toISOString() ?? null,
    cree: row.createdAt.toISOString(),
  });
}

export async function loadGame(): Promise<GameState> {
  const [quests, guardians, fights, profile] = await Promise.all([
    db().compassQuest.findMany({ orderBy: [{ createdAt: "asc" }, { id: "asc" }] }),
    db().compassGuardian.findMany(),
    db().compassFight.findMany(),
    db().compassProfile.findMany(),
  ]);
  const profil: ProfileDocs = {};
  for (const { key, value } of profile) {
    if (!isProfileKey(key)) continue;
    const parsed = profileSchemas[key].safeParse(value);
    if (parsed.success) Object.assign(profil, { [key]: parsed.data });
  }
  return {
    quetes: Object.fromEntries(quests.map((row) => [row.id, toDoc(row)])),
    gardiens: Object.fromEntries(
      guardians.flatMap((row) => {
        const parsed = guardianSchema.safeParse(row.questions);
        return parsed.success ? [[row.questId, parsed.data]] : [];
      }),
    ),
    combats: Object.fromEntries(
      fights.map((row) => [
        row.questId,
        { n: row.attempts, max: row.best, le: row.lastAt.toISOString() },
      ]),
    ),
    profil,
  };
}

export async function saveQuest(id: string, doc: QuestDoc): Promise<void> {
  const row = toRow(doc);
  await db().compassQuest.upsert({ where: { id }, create: { id, ...row }, update: row });
}

/** Supprimer deux fois la même quête n'est pas une erreur. */
export async function deleteQuest(id: string): Promise<void> {
  await db().compassQuest.deleteMany({ where: { id } });
}

const fightRow = (fight: FightDoc) => ({
  attempts: fight.n,
  best: fight.max,
  lastAt: new Date(fight.le),
});

export async function saveFight(questId: string, fight: FightDoc): Promise<void> {
  const row = fightRow(fight);
  await db().compassFight.upsert({
    where: { questId },
    create: { questId, ...row },
    update: row,
  });
}

export async function saveProfile(key: ProfileKey, value: unknown): Promise<void> {
  const json = value as Prisma.InputJsonValue;
  await db().compassProfile.upsert({
    where: { key },
    create: { key, value: json },
    update: { value: json },
  });
}

/**
 * Remplace toute la partie par une sauvegarde, d'un bloc : en cas d'échec, rien n'a changé.
 */
export async function replaceGame(state: GameState): Promise<number> {
  const quests = Object.entries(state.quetes);
  await db().$transaction([
    db().compassQuest.deleteMany(),
    db().compassGuardian.deleteMany(),
    db().compassFight.deleteMany(),
    db().compassProfile.deleteMany(),
    db().compassQuest.createMany({ data: quests.map(([id, doc]) => ({ id, ...toRow(doc) })) }),
    db().compassGuardian.createMany({
      data: Object.entries(state.gardiens).map(([questId, questions]) => ({ questId, questions })),
    }),
    db().compassFight.createMany({
      data: Object.entries(state.combats).map(([questId, fight]) => ({
        questId,
        ...fightRow(fight),
      })),
    }),
    db().compassProfile.createMany({
      data: Object.entries(state.profil).flatMap(([key, value]) =>
        value ? [{ key, value: value as Prisma.InputJsonValue }] : [],
      ),
    }),
  ]);
  return quests.length;
}

/** Pour le tableau de bord : combien de quêtes, combien d'acquises. */
export async function countQuests(): Promise<{ total: number; done: number }> {
  const [total, done] = await Promise.all([
    db().compassQuest.count(),
    db().compassQuest.count({ where: { doneAt: { not: null } } }),
  ]);
  return { total, done };
}
