import { Check, Plus } from "lucide-react";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { DeleteForm, LINK_BUTTON } from "@/components/coulisses/delete-form";
import { FilterLinks } from "@/components/coulisses/filter-links";
import { formMessages } from "@/components/coulisses/form-messages";
import { CoulissesSection } from "@/components/coulisses/section";
import { CoulissesShell } from "@/components/coulisses/shell";
import { Progress } from "@/components/ui/progress";
import { Stamp } from "@/components/ui/stamp";
import { signOut } from "@/features/auth/actions";
import {
  makeProjectActive,
  removeDream,
  removeProject,
  toggleMilestone,
} from "@/features/compass/actions";
import { CompassTabs } from "@/features/compass/compass-tabs";
import { DreamForm, type DreamFormCopy } from "@/features/compass/dream-form";
import { ImportForm } from "@/features/compass/import-form";
import { ProjectForm, type ProjectFormCopy } from "@/features/compass/project-form";
import { getCompass } from "@/features/compass/queries";
import {
  byScore,
  CATEGORIES,
  filterProjects,
  HORIZONS,
  itilProgress,
  PROJECT_FILTERS,
  PROJECT_STATUSES,
  projectFilterFrom,
  projectScore,
  scoreBand,
  VALUE_CHAIN,
  type Category,
  type Horizon,
} from "@/lib/compass/compass";
import { cn } from "@/lib/cn";
import type { CompassProjectRecord, DreamRecord } from "@/features/compass/queries";

export const instant = false;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations({ locale: "fr", namespace: "coulisses.compass.meta" });
  return { title: t("title") };
}

const SHEET = "rounded-sheet border-[1.5px] border-ink bg-sheet";
const DATE = new Intl.DateTimeFormat("fr-FR", { dateStyle: "long", timeZone: "UTC" });
const BAND_CLASSES = {
  high: "bg-ink text-on-fill",
  mid: "bg-kraft text-ink",
  low: "bg-paper text-ink-soft",
} as const;

/** La Boussole du Fondateur : les rêves, la boîte à projets cadrés avec ITIL 4, l'import. */
export default async function CompassPage({
  searchParams,
}: PageProps<"/[locale]/coulisses/boussole">) {
  const { owner, dreams, projects } = await getCompass();
  const [t, tForm] = await Promise.all([
    getTranslations("coulisses.compass"),
    getTranslations("coulisses.form"),
  ]);
  const messages = await formMessages(tForm("saved"));
  const filter = projectFilterFrom((await searchParams).filtre);
  const sorted = filterProjects(byScore(projects), filter);
  const optional = tForm("optional");
  const horizonLabel = (horizon: string) =>
    HORIZONS.includes(horizon as Horizon) ? t(`dreams.horizons.${horizon as Horizon}`) : horizon;
  const categoryLabel = (category: string) =>
    CATEGORIES.includes(category as Category)
      ? t(`projects.categories.${category as Category}`)
      : category;

  const dreamCopy: DreamFormCopy = {
    title: t("dreams.form.title"),
    why: t("dreams.form.why"),
    horizon: t("dreams.form.horizon"),
    obstacle: t("dreams.form.obstacle"),
    firstStep: t("dreams.form.firstStep"),
    milestones: t("dreams.form.milestones"),
    milestonesHint: t("dreams.form.milestonesHint"),
    optional,
    horizons: HORIZONS.map((value) => ({ value, label: t(`dreams.horizons.${value}`) })),
  };

  const activities = Object.fromEntries(
    VALUE_CHAIN.map((activity) => [activity, t(`valueChain.${activity}`)]),
  ) as ProjectFormCopy["activities"];
  const projectCopy: ProjectFormCopy = {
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
    optional,
    activities,
    categories: CATEGORIES.map((value) => ({ value, label: t(`projects.categories.${value}`) })),
    statuses: PROJECT_STATUSES.map((value) => ({ value, label: t(`projects.statuses.${value}`) })),
  };
  const dreamOptions = dreams.map(({ id, title }) => ({ id, title }));

  function dreamCard(dream: DreamRecord) {
    const done = dream.milestones.filter((milestone) => milestone.done).length;
    return (
      <li key={dream.id}>
        <article className={`${SHEET} flex h-full flex-col gap-3 p-5`}>
          <p className="meta text-stamp-strong">{horizonLabel(dream.horizon)}</p>
          <h3 className="font-display text-[1.0625rem] font-semibold wrap-break-word">
            {dream.title}
          </h3>
          {dream.milestones.length > 0 ? (
            <Progress
              current={done}
              total={dream.milestones.length}
              label={t("dreams.milestones", {
                done: String(done),
                total: String(dream.milestones.length),
              })}
            />
          ) : null}
          <p className="meta text-ink-soft">{t("dreams.projects", { count: dream.projects })}</p>
          <details className="min-w-0">
            <summary className={LINK_BUTTON}>{t("dreams.details")}</summary>
            <div className="flex flex-col gap-3 pt-2">
              {(
                [
                  ["why", dream.why],
                  ["obstacle", dream.obstacle],
                  ["firstStep", dream.firstStep],
                ] as const
              ).map(([key, value]) =>
                value ? (
                  <div key={key}>
                    <p className="meta text-ink-soft">{t(`dreams.${key}`)}</p>
                    <p className="wrap-break-word whitespace-pre-line">{value}</p>
                  </div>
                ) : null,
              )}
              <p className="meta text-ink-soft">{t("dreams.milestonesTitle")}</p>
              {dream.milestones.length === 0 ? (
                <p className="text-sm text-ink-soft">{t("dreams.noMilestones")}</p>
              ) : (
                <ul className="flex flex-col">
                  {dream.milestones.map((milestone, index) => (
                    <li key={`${index}-${milestone.text}`}>
                      <form action={toggleMilestone}>
                        <input type="hidden" name="id" value={dream.id} />
                        <input type="hidden" name="index" value={index} />
                        <button
                          type="submit"
                          aria-pressed={milestone.done}
                          className="flex min-h-11 w-full cursor-pointer items-center gap-3 text-left"
                        >
                          <span
                            className={cn(
                              "grid size-6 shrink-0 place-items-center rounded-[3px] border-[1.5px] border-ink",
                              milestone.done && "bg-ink text-on-fill",
                            )}
                          >
                            {milestone.done ? (
                              <Check size={16} strokeWidth={2} aria-hidden />
                            ) : null}
                          </span>
                          <span
                            className={cn(
                              "wrap-break-word",
                              milestone.done && "text-ink-soft line-through",
                            )}
                          >
                            {milestone.text}
                          </span>
                        </button>
                      </form>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </details>
          <div className="mt-auto flex flex-wrap items-start gap-x-6 border-t border-dotted border-ink-soft pt-2">
            <details className="min-w-0 flex-[1_1_100%] sm:flex-initial">
              <summary className={LINK_BUTTON}>{t("dreams.edit")}</summary>
              <div className="pt-3">
                <DreamForm
                  copy={dreamCopy}
                  submit={t("dreams.form.save")}
                  messages={messages}
                  dream={dream}
                />
              </div>
            </details>
            <DeleteForm
              id={dream.id}
              label={t("dreams.delete")}
              confirm={tForm("deleteConfirm")}
              hint={t("dreams.deleteHint")}
              action={removeDream}
            />
          </div>
        </article>
      </li>
    );
  }

  function framing(project: CompassProjectRecord) {
    const blocks: Array<[string, string | null]> = [
      [projectCopy.dimensionLabels.dimOrga.label, project.dimOrga],
      [projectCopy.dimensionLabels.dimInfo.label, project.dimInfo],
      [projectCopy.dimensionLabels.dimPartners.label, project.dimPartners],
      [projectCopy.dimensionLabels.dimFlux.label, project.dimFlux],
      [projectCopy.svsDemand, project.svsDemand],
      [projectCopy.svsValue, project.svsValue],
      [projectCopy.metric, project.metric],
      [projectCopy.notes, project.notes],
    ];
    return (
      <div className="flex flex-col gap-3 pt-2">
        <dl className="grid gap-3 md:grid-cols-2">
          {blocks.map(([label, value]) => (
            <div key={label} className="min-w-0">
              <dt className="meta text-ink-soft">{label}</dt>
              <dd className={cn("wrap-break-word whitespace-pre-line", !value && "text-ink-soft")}>
                {value || t("projects.noValue")}
              </dd>
            </div>
          ))}
        </dl>
        <div>
          <p className="meta text-ink-soft">{projectCopy.valueChain}</p>
          {project.valueChain.length === 0 ? (
            <p className="text-ink-soft">{t("projects.noValue")}</p>
          ) : (
            <ol className="flex flex-col gap-1">
              {project.valueChain.map((step, index) => (
                <li key={step.key} className="wrap-break-word">
                  <span className="font-semibold">
                    {index + 1}. {activities[step.key]}
                  </span>
                  {step.note ? <span className="text-ink-soft"> : {step.note}</span> : null}
                </li>
              ))}
            </ol>
          )}
        </div>
      </div>
    );
  }

  function projectCard(project: CompassProjectRecord) {
    const score = projectScore(project);
    const band = scoreBand(score);
    const formattedScore = score.toLocaleString("fr-FR");
    return (
      <li key={project.id}>
        <article
          className={cn(
            "flex flex-col gap-3 rounded-sheet border-[1.5px] bg-sheet p-5",
            project.active ? "border-stamp-strong" : "border-ink",
          )}
        >
          <header className="flex items-start justify-between gap-3">
            <div className="flex min-w-0 flex-col gap-1">
              <h3 className="font-display text-card font-semibold wrap-break-word">
                {project.title}
              </h3>
              {project.description ? (
                <p className="wrap-break-word text-ink-soft">{project.description}</p>
              ) : null}
            </div>
            <p
              className={cn(
                "shrink-0 rounded-sheet border-[1.5px] border-ink px-2.5 py-1 font-display font-semibold tabular-nums",
                BAND_CLASSES[band],
              )}
            >
              <span aria-hidden>{t("projects.score", { value: formattedScore })}</span>
              <span className="sr-only">{t("projects.scoreLabel", { value: formattedScore })}</span>
            </p>
          </header>
          <ul className="flex flex-wrap gap-2">
            <li className="pill">{t(`projects.statuses.${project.status}`)}</li>
            <li className="pill">{categoryLabel(project.category)}</li>
            {project.target ? <li className="pill max-w-full truncate">{project.target}</li> : null}
            {project.active ? (
              <li>
                <Stamp tone="strong">{t("projects.active")}</Stamp>
              </li>
            ) : null}
          </ul>
          <p className="meta text-ink-soft">
            {t("projects.scores", {
              feasibility: String(project.feasibilityScore),
              impact: String(project.impactScore),
              revenue: String(project.revenueScore),
            })}{" "}
            · {t("projects.itil", { done: String(itilProgress(project)) })} ·{" "}
            {t("projects.addedOn", { date: DATE.format(project.createdAt) })}
          </p>
          {project.dreamTitle || project.fromSheet ? (
            <p className="text-sm text-ink-soft">
              {[
                project.dreamTitle ? t("projects.dream", { title: project.dreamTitle }) : null,
                project.fromSheet ? t("projects.fromSheet") : null,
              ]
                .filter(Boolean)
                .join(" · ")}
            </p>
          ) : null}
          <details className="min-w-0">
            <summary className={LINK_BUTTON}>{t("projects.details")}</summary>
            {framing(project)}
          </details>
          <div className="flex flex-wrap items-start gap-x-6 gap-y-1 border-t border-dotted border-ink-soft pt-2">
            <form action={makeProjectActive}>
              <input type="hidden" name="id" value={project.active ? "" : project.id} />
              <button type="submit" className={`${LINK_BUTTON} text-stamp-strong`}>
                {project.active ? t("projects.clearActive") : t("projects.makeActive")}
              </button>
            </form>
            <details className="min-w-0 flex-[1_1_100%] sm:flex-initial sm:basis-auto">
              <summary className={LINK_BUTTON}>{t("projects.edit")}</summary>
              <div className="pt-3">
                <ProjectForm
                  copy={projectCopy}
                  submit={t("projects.form.save")}
                  dreams={dreamOptions}
                  messages={messages}
                  project={project}
                />
              </div>
            </details>
            <DeleteForm
              id={project.id}
              label={t("projects.delete")}
              confirm={tForm("deleteConfirm")}
              action={removeProject}
            />
          </div>
        </article>
      </li>
    );
  }

  return (
    <CoulissesShell
      current="compass"
      ownerName={owner.name}
      signOut={signOut}
      title={t("title")}
      lead={t("lead")}
    >
      <CompassTabs current="projects" />

      <CoulissesSection
        id="projets"
        eyebrow={t("projects.eyebrow")}
        title={t("projects.title")}
        lead={t("projects.lead")}
      >
        <details className={SHEET}>
          <summary className={`${LINK_BUTTON} px-4 sm:px-6`}>
            <Plus size={20} strokeWidth={1.5} absoluteStrokeWidth aria-hidden />
            {t("projects.add")}
          </summary>
          <div className="border-t border-rule p-4 sm:p-6">
            <ProjectForm
              copy={projectCopy}
              submit={t("projects.form.submit")}
              dreams={dreamOptions}
              messages={messages}
            />
          </div>
        </details>
        <FilterLinks
          label={t("projects.filters.label")}
          items={PROJECT_FILTERS.map((key) => ({
            key,
            href:
              key === "all"
                ? "/coulisses/boussole#projets"
                : `/coulisses/boussole?filtre=${key}#projets`,
            label: t(`projects.filters.${key}`),
            current: key === filter,
          }))}
        />
        {projects.length === 0 ? (
          <p className="text-ink-soft">{t("projects.empty")}</p>
        ) : sorted.length === 0 ? (
          <p className="text-ink-soft">{t("projects.emptyFilter")}</p>
        ) : (
          <ol className="flex flex-col gap-4">{sorted.map(projectCard)}</ol>
        )}
      </CoulissesSection>

      <CoulissesSection
        id="reves"
        eyebrow={t("dreams.eyebrow")}
        title={t("dreams.title")}
        lead={t("dreams.lead")}
      >
        <details className={SHEET}>
          <summary className={`${LINK_BUTTON} px-4 sm:px-6`}>
            <Plus size={20} strokeWidth={1.5} absoluteStrokeWidth aria-hidden />
            {t("dreams.add")}
          </summary>
          <div className="border-t border-rule p-4 sm:p-6">
            <DreamForm copy={dreamCopy} submit={t("dreams.form.submit")} messages={messages} />
          </div>
        </details>
        {dreams.length === 0 ? (
          <p className="text-ink-soft">{t("dreams.empty")}</p>
        ) : (
          <ul className="grid gap-4 md:grid-cols-2">{dreams.map(dreamCard)}</ul>
        )}
      </CoulissesSection>

      <CoulissesSection
        id="import"
        eyebrow={t("import.eyebrow")}
        title={t("import.title")}
        lead={t("import.lead")}
      >
        <ImportForm
          copy={{
            file: t("import.file"),
            submit: t("import.submit"),
            pending: t("import.pending"),
            errors: { file: t("import.errors.file"), format: t("import.errors.format") },
            done: t.raw("import.done") as string,
          }}
        />
      </CoulissesSection>
    </CoulissesShell>
  );
}
