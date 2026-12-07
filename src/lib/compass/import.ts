import {
  SCORE_MAX,
  SCORE_MIN,
  type Category,
  type Horizon,
  type Milestone,
  type ProjectStatus,
  type ValueChainStep,
  milestonesFrom,
  valueChainFrom,
} from "./compass";
import { parseYmd } from "./dates";
import type { Pillar, PostLang, PostStatus } from "./posts";
import type { TaskHorizon, TaskStatus } from "./tasks";

/**
 * Lecture d'un export JSON de l'artefact « La Boussole du Fondateur » (version 3 :
 * dreams, projects, tasks, posts, checks). Tout est lu avec indulgence : une valeur
 * inconnue prend sa valeur par défaut, un texte trop long est coupé, un élément sans
 * identifiant ni titre est ignoré. Les libellés français de l'artefact deviennent les
 * clés des Coulisses.
 */

type Raw = Record<string, unknown>;

export type DreamImport = {
  importedId: string;
  title: string;
  why: string | null;
  horizon: Horizon;
  obstacle: string | null;
  firstStep: string | null;
  milestones: Milestone[];
  createdAt: Date;
};

export type ProjectImport = {
  importedId: string;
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
  createdAt: Date;
};

export type TaskImport = {
  importedId: string;
  title: string;
  notes: string | null;
  horizon: TaskHorizon | null;
  importance: number;
  due: Date | null;
  status: TaskStatus;
  project: string | null;
  doneAt: Date | null;
  createdAt: Date;
};

export type PostImport = {
  importedId: string;
  title: string;
  pillar: Pillar;
  lang: PostLang;
  status: PostStatus;
  date: Date | null;
  body: string;
  impressions: number | null;
  reactions: number | null;
  comments: number | null;
  followers: number | null;
  createdAt: Date;
};

export type CompassImport = {
  dreams: DreamImport[];
  projects: ProjectImport[];
  tasks: TaskImport[];
  posts: PostImport[];
  /** Les cases cochées du plan à 30 jours, numérotées à partir de 1 (c1, c2…). */
  checks: number[];
};

const CATEGORY_LABELS: Record<string, Category> = {
  fintech: "fintech",
  "social / impact": "social-impact",
  "e-commerce": "e-commerce",
  productivité: "productivity",
  "outils dev": "dev-tools",
  éducation: "education",
  santé: "health",
  logistique: "logistics",
  agritech: "agritech",
  "jeu vidéo": "video-game",
  "culture / créatif": "culture",
  infrastructure: "infrastructure",
  événementiel: "events",
  "mission client": "client-mission",
  autre: "other",
};

const PROJECT_STATUS_LABELS: Record<string, ProjectStatus> = {
  idée: "IDEA",
  exploration: "EXPLORATION",
  "en cours": "IN_PROGRESS",
  livré: "DELIVERED",
  "en pause": "PAUSED",
  abandonné: "ABANDONED",
};

const VALUE_CHAIN_KEYS: Record<string, string> = {
  plan: "plan",
  improve: "improve",
  engage: "engage",
  design: "design-transition",
  build: "obtain-build",
  deliver: "deliver-support",
};

const DREAM_HORIZONS: Record<string, Horizon> = {
  "6 mois": "6M",
  "1 an": "1Y",
  "2 ans": "2Y",
  "3 ans": "3Y",
  "5 ans": "5Y",
  "10 ans": "10Y",
  "20 ans": "20Y",
};

const TASK_HORIZONS: Record<string, TaskHorizon> = {
  "court terme": "SHORT",
  "moyen terme": "MEDIUM",
  "long terme": "LONG",
};

const TASK_STATUS_LABELS: Record<string, TaskStatus> = {
  "à faire": "TODO",
  "en cours": "IN_PROGRESS",
  fait: "DONE",
};

const PILLAR_KEYS: Record<string, Pillar> = {
  construire: "BUILD",
  apprendre: "LEARN",
  fintech: "FINTECH",
  design: "DESIGN",
};

const POST_STATUS_LABELS: Record<string, PostStatus> = {
  idée: "IDEA",
  brouillon: "DRAFT",
  programmé: "SCHEDULED",
  publié: "PUBLISHED",
};

function isRecord(value: unknown): value is Raw {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function str(value: unknown, max: number): string {
  if (typeof value === "number") return String(value);
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

function optional(value: unknown, max: number): string | null {
  return str(value, max) || null;
}

function lookup<T>(table: Record<string, T>, value: unknown, fallback: T): T {
  return table[str(value, 60).toLowerCase()] ?? fallback;
}

function score(value: unknown): number {
  const number = Math.round(Number(value));
  if (!Number.isFinite(number)) return 5;
  return Math.min(SCORE_MAX, Math.max(SCORE_MIN, number));
}

function count(value: unknown): number | null {
  if (value === "" || value === null || value === undefined) return null;
  const number = Math.round(Number(value));
  return Number.isFinite(number) && number >= 0 ? number : null;
}

/** « 27/11/2026 » en date (UTC), ou null. */
function frenchDate(value: unknown): Date | null {
  const match = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(str(value, 20));
  if (!match) return null;
  return parseYmd(`${match[3]}-${match[2]?.padStart(2, "0")}-${match[1]?.padStart(2, "0")}`);
}

/** La date de création : createdTs, en millisecondes ou en secondes, sinon createdAt. */
function created(item: Raw, now: Date): Date {
  const ts = Number(item.createdTs);
  if (Number.isFinite(ts) && ts > 0) return new Date(ts < 1e12 ? ts * 1000 : ts);
  return frenchDate(item.createdAt) ?? now;
}

function items(data: Raw, key: string): Raw[] {
  const list = data[key];
  return Array.isArray(list) ? list.filter(isRecord) : [];
}

function identified(item: Raw, titleKey: string): { importedId: string; title: string } | null {
  const importedId = str(item.id, 80);
  const title = str(item[titleKey], 200);
  return importedId && title ? { importedId, title } : null;
}

/** L'export lu, ou null si ce n'est pas un export de la Boussole. */
export function parseCompassExport(data: unknown, now = new Date()): CompassImport | null {
  if (!isRecord(data)) return null;
  const known = ["dreams", "projects", "tasks", "posts"].some((key) => Array.isArray(data[key]));
  if (!known) return null;

  const dreams = items(data, "dreams").flatMap((item): DreamImport[] => {
    const id = identified(item, "title");
    if (!id) return [];
    return [
      {
        ...id,
        title: id.title.slice(0, 160),
        why: optional(item.why, 2000),
        horizon: lookup(DREAM_HORIZONS, item.horizon, "3Y"),
        obstacle: optional(item.obstacle, 2000),
        firstStep: optional(item.firststep ?? item.firstStep, 600),
        milestones: milestonesFrom(item.milestones).slice(0, 20),
        createdAt: created(item, now),
      },
    ];
  });

  const projects = items(data, "projects").flatMap((item): ProjectImport[] => {
    const id = identified(item, "name");
    if (!id) return [];
    const chain = Array.isArray(item.valueChain) ? item.valueChain : [];
    return [
      {
        ...id,
        title: id.title.slice(0, 160),
        description: optional(item.desc, 2000),
        target: optional(item.target, 600),
        category: lookup(CATEGORY_LABELS, item.category, "other"),
        metric: optional(item.metric, 400),
        status: lookup(PROJECT_STATUS_LABELS, item.status, "IDEA"),
        notes: optional(item.notes, 6000),
        dimOrga: optional(item.dimOrga, 2000),
        dimInfo: optional(item.dimInfo, 2000),
        dimPartners: optional(item.dimPartners, 2000),
        dimFlux: optional(item.dimFlux, 2000),
        svsDemand: optional(item.svsDemand, 2000),
        svsValue: optional(item.svsValue, 2000),
        valueChain: valueChainFrom(
          chain.map((step) =>
            isRecord(step) ? { ...step, key: VALUE_CHAIN_KEYS[str(step.key, 20)] } : step,
          ),
        ),
        feasibilityScore: score(item.feasibility),
        impactScore: score(item.impact),
        revenueScore: score(item.revenue),
        createdAt: created(item, now),
      },
    ];
  });

  const tasks = items(data, "tasks").flatMap((item): TaskImport[] => {
    const id = identified(item, "title");
    if (!id) return [];
    const status = lookup(TASK_STATUS_LABELS, item.status, "TODO");
    const importance = Math.round(Number(item.importance));
    return [
      {
        ...id,
        notes: optional(item.notes, 2000),
        horizon: TASK_HORIZONS[str(item.horizon, 30).toLowerCase()] ?? null,
        importance: importance >= 1 && importance <= 4 ? importance : 4,
        due: parseYmd(str(item.due, 10)),
        status,
        project: optional(item.project, 80),
        doneAt: status === "DONE" ? (frenchDate(item.doneAt) ?? now) : null,
        createdAt: created(item, now),
      },
    ];
  });

  const posts = items(data, "posts").flatMap((item): PostImport[] => {
    const id = identified(item, "title");
    if (!id) return [];
    return [
      {
        ...id,
        pillar: lookup(PILLAR_KEYS, item.pillar, "BUILD"),
        lang: str(item.lang, 2).toUpperCase() === "EN" ? "EN" : "FR",
        status: lookup(POST_STATUS_LABELS, item.status, "IDEA"),
        date: parseYmd(str(item.date, 10)),
        body: typeof item.body === "string" ? item.body.slice(0, 3000) : "",
        impressions: count(item.impressions),
        reactions: count(item.reactions),
        comments: count(item.comments),
        followers: count(item.followers),
        createdAt: created(item, now),
      },
    ];
  });

  const checks = isRecord(data.checks)
    ? Object.entries(data.checks).flatMap(([key, value]) => {
        const match = /^c(\d{1,3})$/.exec(key);
        return match && value === true ? [Number(match[1])] : [];
      })
    : [];

  return { dreams, projects, tasks, posts, checks: checks.sort((a, b) => a - b) };
}
