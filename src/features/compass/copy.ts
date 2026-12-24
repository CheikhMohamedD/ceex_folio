import { getTranslations } from "next-intl/server";
import { CATEGORIES, HORIZONS, PROJECT_STATUSES, VALUE_CHAIN } from "@/lib/compass/compass";
import { PILLARS, POST_LANGS, POST_STATUSES } from "@/lib/compass/posts";
import { IMPORTANCE_LEVELS, TASK_HORIZONS, TASK_STATUSES } from "@/lib/compass/tasks";
import type { DreamFormCopy } from "./dream-form";
import type { PostFormCopy } from "./post-form";
import type { ProjectFormCopy } from "./project-form";
import type { TaskFormCopy } from "./task-form";

/** Les textes des formulaires des carnets, préparés côté serveur pour les composants client. */

export async function dreamFormCopy(): Promise<DreamFormCopy> {
  const t = await getTranslations("coulisses.compass.dreams");
  const tForm = await getTranslations("coulisses.form");
  return {
    title: t("form.title"),
    why: t("form.why"),
    horizon: t("form.horizon"),
    obstacle: t("form.obstacle"),
    firstStep: t("form.firstStep"),
    milestones: t("form.milestones"),
    milestonesHint: t("form.milestonesHint"),
    optional: tForm("optional"),
    horizons: HORIZONS.map((value) => ({ value, label: t(`horizons.${value}`) })),
  };
}

export async function projectFormCopy(): Promise<ProjectFormCopy> {
  const t = await getTranslations("coulisses.compass");
  const tForm = await getTranslations("coulisses.form");
  const activities = Object.fromEntries(
    VALUE_CHAIN.map((activity) => [activity, t(`valueChain.${activity}`)]),
  ) as ProjectFormCopy["activities"];
  return {
    basics: t("projects.form.basics"),
    title: t("projects.form.title"),
    description: t("projects.form.description"),
    target: t("projects.form.target"),
    category: t("projects.form.category"),
    metric: t("projects.form.metric"),
    status: t("projects.form.status"),
    notes: t("projects.form.notes"),
    dream: t("projects.form.dream"),
    noDream: t("projects.form.noDream"),
    dimensions: t("projects.form.dimensions"),
    dimensionLabels: {
      dimOrga: { label: t("projects.form.dimOrga"), hint: t("projects.form.dimOrgaHint") },
      dimInfo: { label: t("projects.form.dimInfo"), hint: t("projects.form.dimInfoHint") },
      dimPartners: {
        label: t("projects.form.dimPartners"),
        hint: t("projects.form.dimPartnersHint"),
      },
      dimFlux: { label: t("projects.form.dimFlux"), hint: t("projects.form.dimFluxHint") },
    },
    system: t("projects.form.system"),
    svsDemand: t("projects.form.svsDemand"),
    svsDemandHint: t("projects.form.svsDemandHint"),
    valueChain: t("projects.form.valueChain"),
    valueChainHint: t("projects.form.valueChainHint"),
    valueChainNotes: Object.fromEntries(
      VALUE_CHAIN.map((activity) => [
        activity,
        t("projects.form.valueChainNote", { activity: activities[activity] }),
      ]),
    ) as ProjectFormCopy["valueChainNotes"],
    svsValue: t("projects.form.svsValue"),
    scoring: t("projects.form.scoring"),
    feasibility: t("projects.form.feasibility"),
    impact: t("projects.form.impact"),
    revenue: t("projects.form.revenue"),
    optional: tForm("optional"),
    activities,
    categories: CATEGORIES.map((value) => ({ value, label: t(`projects.categories.${value}`) })),
    statuses: PROJECT_STATUSES.map((value) => ({ value, label: t(`projects.statuses.${value}`) })),
  };
}

export async function taskFormCopy(): Promise<TaskFormCopy> {
  const t = await getTranslations("coulisses.compass.tasks");
  const tForm = await getTranslations("coulisses.form");
  return {
    title: t("form.title"),
    notes: t("form.notes"),
    notesHint: t("form.notesHint"),
    horizon: t("form.horizon"),
    importance: t("form.importance"),
    due: t("form.due"),
    status: t("form.status"),
    project: t("form.project"),
    projectHint: t("form.projectHint"),
    optional: tForm("optional"),
    horizons: [
      ...TASK_HORIZONS.map((value) => ({ value, label: t(`horizonOptions.${value}`) })),
      { value: "" as const, label: t("horizonOptions.none") },
    ],
    importances: IMPORTANCE_LEVELS.map((level) => ({
      value: level,
      label: t("importanceOption", {
        level: String(level),
        name: t(`importance.${String(level) as "1"}`),
      }),
    })),
    statuses: TASK_STATUSES.map((value) => ({ value, label: t(`statuses.${value}`) })),
  };
}

export async function postFormCopy(): Promise<PostFormCopy> {
  const t = await getTranslations("coulisses.compass.posts");
  const tForm = await getTranslations("coulisses.form");
  return {
    title: t("form.title"),
    pillar: t("form.pillar"),
    lang: t("form.lang"),
    status: t("form.status"),
    date: t("form.date"),
    dateHint: t("form.dateHint"),
    body: t("form.body"),
    bodyHint: t("form.bodyHint"),
    count: t("form.count", { count: "{count}" }),
    preview: t("form.preview"),
    previewEmpty: t("form.previewEmpty"),
    more: t("form.more"),
    results: t("form.results"),
    impressions: t("form.impressions"),
    reactions: t("form.reactions"),
    comments: t("form.comments"),
    followers: t("form.followers"),
    copy: t("form.copy"),
    copied: t("form.copied"),
    copyFailed: t("form.copyFailed"),
    optional: tForm("optional"),
    pillars: PILLARS.map((value) => ({ value, label: t(`pillars.${value}`) })),
    langs: POST_LANGS.map((value) => ({ value, label: t(`langs.${value}`) })),
    statuses: POST_STATUSES.map((value) => ({ value, label: t(`statuses.${value}`) })),
  };
}
