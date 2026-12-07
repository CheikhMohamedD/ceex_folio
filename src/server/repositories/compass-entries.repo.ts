import { defaultEntryRows, type EntryItem, type Section, type Tone } from "@/lib/compass/entries";
import { db } from "@/server/db";

/** Le contenu de la Boussole : agenda, rituels, forces, faiblesses et plans. */

const SELECT = {
  id: true,
  section: true,
  group: true,
  position: true,
  label: true,
  title: true,
  body: true,
  extra: true,
  tone: true,
  done: true,
} as const;

/** Verrou des deux premières ouvertures simultanées : le contenu n'est créé qu'une fois. */
const SEED_LOCK = 720_261_207;

/** Crée le contenu de l'artefact si la table est vide : à la première ouverture seulement. */
async function seedEntries(): Promise<void> {
  if ((await db().compassEntry.count()) > 0) return;
  await db().$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(${SEED_LOCK})`;
    if ((await tx.compassEntry.count()) === 0) {
      await tx.compassEntry.createMany({ data: defaultEntryRows() });
    }
  });
}

/** Les entrées des sections demandées, triées par position. */
export async function listEntries(sections: readonly Section[]): Promise<EntryItem[]> {
  await seedEntries();
  return db().compassEntry.findMany({
    where: { section: { in: [...sections] } },
    orderBy: [{ position: "asc" }, { createdAt: "asc" }],
    select: SELECT,
  });
}

export type EntryInput = {
  group: string;
  label: string | null;
  title: string;
  body: string | null;
  extra: string | null;
  tone: Tone;
};

/** Une nouvelle entrée se place à la fin de son bloc (ou de la section, pour un nouveau bloc). */
export async function createEntry(section: Section, data: EntryInput): Promise<void> {
  await db().$transaction(async (tx) => {
    const inGroup = await tx.compassEntry.aggregate({
      where: { section, group: data.group },
      _max: { position: true },
    });
    const inSection = await tx.compassEntry.aggregate({
      where: { section },
      _max: { position: true },
    });
    const last = inGroup._max.position ?? inSection._max.position ?? 0;
    // Les entrées des blocs suivants reculent d'un cran pour lui faire de la place.
    await tx.compassEntry.updateMany({
      where: { section, position: { gt: last } },
      data: { position: { increment: 10 } },
    });
    await tx.compassEntry.create({ data: { ...data, section, position: last + 10 } });
  });
}

export async function updateEntry(id: string, data: EntryInput): Promise<void> {
  await db().compassEntry.update({ where: { id }, data });
}

export async function deleteEntry(id: string): Promise<void> {
  await db().compassEntry.delete({ where: { id } });
}

export async function setEntryDone(id: string, done: boolean): Promise<void> {
  await db().compassEntry.update({
    where: { id },
    data: { done, doneAt: done ? new Date() : null },
  });
}

/** Échange une entrée avec sa voisine du même bloc. Sans voisine, rien ne bouge. */
export async function moveEntry(id: string, direction: "up" | "down"): Promise<void> {
  await db().$transaction(async (tx) => {
    const entry = await tx.compassEntry.findUniqueOrThrow({
      where: { id },
      select: { section: true, group: true, position: true },
    });
    const neighbour = await tx.compassEntry.findFirst({
      where: {
        section: entry.section,
        group: entry.group,
        position: direction === "up" ? { lt: entry.position } : { gt: entry.position },
      },
      orderBy: { position: direction === "up" ? "desc" : "asc" },
      select: { id: true, position: true },
    });
    if (!neighbour) return;
    await tx.compassEntry.update({ where: { id }, data: { position: neighbour.position } });
    await tx.compassEntry.update({
      where: { id: neighbour.id },
      data: { position: entry.position },
    });
  });
}

/** Coche les cases du plan à 30 jours données par leur rang (1 pour la première). */
export async function checkPlanEntries(ranks: readonly number[]): Promise<number> {
  if (ranks.length === 0) return 0;
  await seedEntries();
  return db().$transaction(async (tx) => {
    const plan = await tx.compassEntry.findMany({
      where: { section: "PLAN_30" },
      orderBy: { position: "asc" },
      select: { id: true },
    });
    const ids = ranks.flatMap((rank) => (plan[rank - 1] ? [plan[rank - 1]!.id] : []));
    const { count } = await tx.compassEntry.updateMany({
      where: { id: { in: ids }, done: false },
      data: { done: true, doneAt: new Date() },
    });
    return count;
  });
}
