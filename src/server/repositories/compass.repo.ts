import type { Prisma } from "@/generated/prisma/client";
import {
  milestonesFrom,
  valueChainFrom,
  type Category,
  type Horizon,
  type Milestone,
  type ProjectStatus,
  type ValueChainStep,
} from "@/lib/compass/compass";
import { db } from "@/server/db";

/** La Boussole : les Rêves et la Boîte à projets. */

export type DreamRecord = {
  id: string;
  title: string;
  why: string | null;
  horizon: string;
  obstacle: string | null;
  firstStep: string | null;
  milestones: Milestone[];
  createdAt: Date;
  projects: number;
};

export type DreamInput = {
  title: string;
  why: string | null;
  horizon: Horizon;
  obstacle: string | null;
  firstStep: string | null;
  milestones: Milestone[];
};

export async function listDreams(): Promise<DreamRecord[]> {
  const dreams = await db().dream.findMany({
    orderBy: { createdAt: "asc" },
    omit: { importedId: true, updatedAt: true },
    include: { _count: { select: { projects: true } } },
  });
  return dreams.map(({ _count, milestones, ...dream }) => ({
    ...dream,
    milestones: milestonesFrom(milestones),
    projects: _count.projects,
  }));
}

export async function findDreamMilestones(id: string): Promise<Milestone[] | null> {
  const dream = await db().dream.findUnique({ where: { id }, select: { milestones: true } });
  return dream ? milestonesFrom(dream.milestones) : null;
}

export async function createDream(data: DreamInput): Promise<void> {
  await db().dream.create({ data });
}

export async function updateDream(id: string, data: DreamInput): Promise<void> {
  await db().dream.update({ where: { id }, data });
}

export async function setDreamMilestones(id: string, milestones: Milestone[]): Promise<void> {
  await db().dream.update({ where: { id }, data: { milestones } });
}

/** Les projets reliés au rêve restent dans la boîte, sans rêve. */
export async function deleteDream(id: string): Promise<void> {
  await db().dream.delete({ where: { id } });
}

export type CompassProjectRecord = {
  id: string;
  title: string;
  description: string | null;
  target: string | null;
  category: string;
  metric: string | null;
  status: ProjectStatus;
  notes: string | null;
  dimOrga: string | null;
  dimInfo: string | null;
  dimPartners: string | null;
  dimFlux: string | null;
  svsDemand: string | null;
  svsValue: string | null;
  valueChain: ValueChainStep[];
  feasibilityScore: number;
  impactScore: number;
  revenueScore: number;
  active: boolean;
  dreamId: string | null;
  dreamTitle: string | null;
  /** La fiche de cadrage d'où vient le projet, s'il sort du parking de Cheikh 2.0. */
  fromSheet: boolean;
  createdAt: Date;
  updatedAt: Date;
};

const PROJECT_OMIT = { importedId: true } as const;

const PROJECT_INCLUDE = {
  dream: { select: { title: true } },
  framingSheet: { select: { id: true } },
} as const;

type ProjectRow = Prisma.CompassProjectGetPayload<{
  include: typeof PROJECT_INCLUDE;
  omit: typeof PROJECT_OMIT;
}>;

function toRecord({
  dream,
  framingSheet,
  valueChain,
  ...project
}: ProjectRow): CompassProjectRecord {
  return {
    ...project,
    valueChain: valueChainFrom(valueChain),
    dreamTitle: dream?.title ?? null,
    fromSheet: framingSheet !== null,
  };
}

export async function listCompassProjects(): Promise<CompassProjectRecord[]> {
  const projects = await db().compassProject.findMany({
    include: PROJECT_INCLUDE,
    omit: PROJECT_OMIT,
  });
  return projects.map(toRecord);
}

export async function activeCompassProject(): Promise<CompassProjectRecord | null> {
  const project = await db().compassProject.findFirst({
    where: { active: true },
    include: PROJECT_INCLUDE,
    omit: PROJECT_OMIT,
  });
  return project ? toRecord(project) : null;
}

export type CompassProjectInput = {
  title: string;
  description: string | null;
  target: string | null;
  category: Category;
  metric: string | null;
  status: ProjectStatus;
  notes: string | null;
  dimOrga: string | null;
  dimInfo: string | null;
  dimPartners: string | null;
  dimFlux: string | null;
  svsDemand: string | null;
  svsValue: string | null;
  valueChain: ValueChainStep[];
  feasibilityScore: number;
  impactScore: number;
  revenueScore: number;
  dreamId: string | null;
};

export async function createCompassProject(data: CompassProjectInput): Promise<void> {
  await db().compassProject.create({ data });
}

export async function updateCompassProject(id: string, data: CompassProjectInput): Promise<void> {
  await db().compassProject.update({ where: { id }, data });
}

/** Un seul projet actif à la fois (BUG-01 de Cheikh 2.0) ; null n'en garde aucun. */
export async function setActiveCompassProject(id: string | null): Promise<void> {
  await db().$transaction([
    db().compassProject.updateMany({ where: { active: true }, data: { active: false } }),
    ...(id ? [db().compassProject.update({ where: { id }, data: { active: true } })] : []),
  ]);
}

export async function deleteCompassProject(id: string): Promise<void> {
  await db().compassProject.delete({ where: { id } });
}
