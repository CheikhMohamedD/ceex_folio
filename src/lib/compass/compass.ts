/**
 * La Boussole du Fondateur, rêves et projets. Un rêve se décompose en jalons ; un
 * projet se cadre avec ITIL 4 (quatre dimensions, système de valeur, chaîne de valeur)
 * et se note sur trois critères, de 1 à 10. Repris de l'artefact du même nom.
 */
export const SCORE_MIN = 1;
export const SCORE_MAX = 10;

/** Les six activités de la chaîne de valeur des services d'ITIL 4. */
export const VALUE_CHAIN = [
  "plan",
  "improve",
  "engage",
  "design-transition",
  "obtain-build",
  "deliver-support",
] as const;
export type ValueChainActivity = (typeof VALUE_CHAIN)[number];

/** Une activité mobilisée par un projet, et comment, concrètement. */
export type ValueChainStep = { key: ValueChainActivity; note: string };

export const PROJECT_STATUSES = [
  "IDEA",
  "EXPLORATION",
  "IN_PROGRESS",
  "DELIVERED",
  "PAUSED",
  "ABANDONED",
] as const;
export type ProjectStatus = (typeof PROJECT_STATUSES)[number];

export const CATEGORIES = [
  "fintech",
  "social-impact",
  "e-commerce",
  "productivity",
  "dev-tools",
  "education",
  "health",
  "logistics",
  "agritech",
  "video-game",
  "culture",
  "infrastructure",
  "events",
  "client-mission",
  "other",
] as const;
export type Category = (typeof CATEGORIES)[number];

/** Échéance d'un rêve. */
export const HORIZONS = ["6M", "1Y", "2Y", "3Y", "5Y", "10Y", "20Y"] as const;
export type Horizon = (typeof HORIZONS)[number];

export type Milestone = { text: string; done: boolean };

/** Les sept champs du cadrage ITIL ; la chaîne de valeur compte si une activité est choisie. */
export const ITIL_FIELDS = [
  "dimOrga",
  "dimInfo",
  "dimPartners",
  "dimFlux",
  "svsDemand",
  "valueChain",
  "svsValue",
] as const;

export type ScoredProject = {
  feasibilityScore: number;
  impactScore: number;
  revenueScore: number;
  createdAt: Date;
};

/** Score global : la moyenne des trois notes, à un chiffre après la virgule. */
export function projectScore(
  project: Pick<ScoredProject, "feasibilityScore" | "impactScore" | "revenueScore">,
): number {
  const sum = project.feasibilityScore + project.impactScore + project.revenueScore;
  return Math.round((sum / 3) * 10) / 10;
}

export type ScoreBand = "high" | "mid" | "low";

/** 7 et plus : prioritaire ; de 4,5 à 7 : à mûrir ; en dessous : à explorer. */
export function scoreBand(score: number): ScoreBand {
  if (score >= 7) return "high";
  if (score >= 4.5) return "mid";
  return "low";
}

/** Les meilleurs scores d'abord ; à score égal, le plus ancien avant le plus récent. */
export function byScore<T extends ScoredProject>(projects: readonly T[]): T[] {
  return [...projects].sort(
    (a, b) => projectScore(b) - projectScore(a) || a.createdAt.getTime() - b.createdAt.getTime(),
  );
}

export const PROJECT_FILTERS = ["all", "high", "mid", "low", "active"] as const;
export type ProjectFilter = (typeof PROJECT_FILTERS)[number];

export function projectFilterFrom(value: unknown): ProjectFilter {
  return PROJECT_FILTERS.find((filter) => filter === value) ?? "all";
}

/** Les projets d'un filtre de la boîte ; « active » garde ceux en cours. */
export function filterProjects<T extends ScoredProject & { status: string }>(
  projects: readonly T[],
  filter: ProjectFilter,
): T[] {
  if (filter === "all") return [...projects];
  if (filter === "active") return projects.filter((project) => project.status === "IN_PROGRESS");
  return projects.filter((project) => scoreBand(projectScore(project)) === filter);
}

type Framed = Partial<
  Record<Exclude<(typeof ITIL_FIELDS)[number], "valueChain">, string | null>
> & {
  valueChain: readonly unknown[];
};

/** Combien des sept champs du cadrage ITIL sont remplis. */
export function itilProgress(project: Framed): number {
  return ITIL_FIELDS.filter((key) =>
    key === "valueChain" ? project.valueChain.length > 0 : Boolean(project[key]?.trim()),
  ).length;
}

function isActivity(value: unknown): value is ValueChainActivity {
  return VALUE_CHAIN.includes(value as ValueChainActivity);
}

/** La chaîne de valeur lue en base : activités connues, sans doublon, dans l'ordre enregistré. */
export function valueChainFrom(value: unknown): ValueChainStep[] {
  if (!Array.isArray(value)) return [];
  const steps: ValueChainStep[] = [];
  for (const item of value) {
    const key = typeof item === "string" ? item : (item as { key?: unknown } | null)?.key;
    if (!isActivity(key) || steps.some((step) => step.key === key)) continue;
    const note = typeof item === "object" && item ? (item as { note?: unknown }).note : "";
    steps.push({ key, note: typeof note === "string" ? note.slice(0, 400) : "" });
  }
  return steps;
}

/**
 * La chaîne de valeur envoyée par le formulaire, qui liste les activités dans l'ordre
 * canonique : celles déjà choisies gardent leur place dans le flux, les nouvelles
 * s'ajoutent à la suite.
 */
export function mergeValueChain(
  previousOrder: readonly string[],
  checked: readonly ValueChainStep[],
): ValueChainStep[] {
  const kept = previousOrder
    .map((key) => checked.find((step) => step.key === key))
    .filter((step): step is ValueChainStep => step !== undefined);
  return [...kept, ...checked.filter((step) => !kept.includes(step))];
}

/** Les jalons lus en base : du texte non vide, coché ou non. */
export function milestonesFrom(value: unknown): Milestone[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item) => {
    const text = typeof item === "string" ? item : (item as { text?: unknown } | null)?.text;
    if (typeof text !== "string" || !text.trim()) return [];
    return [{ text: text.trim().slice(0, 300), done: Boolean((item as { done?: unknown }).done) }];
  });
}

/**
 * Les jalons saisis, un par ligne. Un jalon dont le texte n'a pas changé garde sa
 * case cochée.
 */
export function milestonesFromLines(lines: string, previous: readonly Milestone[]): Milestone[] {
  return lines
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .slice(0, 20)
    .map((text) => ({
      text: text.slice(0, 300),
      done: previous.find((milestone) => milestone.text === text)?.done ?? false,
    }));
}

/** Part des jalons atteints, de 0 à 100. */
export function dreamProgress(milestones: readonly Milestone[]): number {
  if (milestones.length === 0) return 0;
  return Math.round((milestones.filter((m) => m.done).length / milestones.length) * 100);
}
