import type { Metadata, Route } from "next";
import { getTranslations } from "next-intl/server";
import Link from "next/link";
import { SubmitButton } from "@/components/coulisses/action-form";
import { AddPanel, EditPanel } from "@/components/coulisses/add-panel";
import { Tabs } from "@/components/coulisses/chapters";
import { deleteCopy } from "@/components/coulisses/delete-copy";
import { DeletePanel } from "@/components/coulisses/delete-panel";
import { formMessages } from "@/components/coulisses/form-messages";
import { Icon, type CoulissesIcon } from "@/components/coulisses/icon";
import { Journal, type JournalEntry } from "@/components/coulisses/journal";
import { journalCopy, linkedEntry } from "@/components/coulisses/journal-copy";
import { Gain, Parchment, Passage } from "@/components/coulisses/parchment";
import { makeProjectActive, removeProject } from "@/features/compass/actions";
import { projectFormCopy } from "@/features/compass/copy";
import { NotebookChapters } from "@/features/compass/notebook-chapters";
import { ProjectForm } from "@/features/compass/project-form";
import { getCompass, type CompassProjectRecord } from "@/features/compass/queries";
import {
  byScore,
  CATEGORIES,
  filterProjects,
  itilProgress,
  PROJECT_FILTERS,
  projectFilterFrom,
  projectScore,
  type Category,
  type ProjectStatus,
} from "@/lib/compass/compass";

export const instant = false;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations({ locale: "fr", namespace: "coulisses.compass.tabs" });
  return { title: t("projets") };
}

const IMAGE = "entre";
const DATE = new Intl.DateTimeFormat("fr-FR", { dateStyle: "long", timeZone: "UTC" });
const SCORE = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 1 });
const ICONS: Record<ProjectStatus, CoulissesIcon> = {
  IDEA: "bulb",
  EXPLORATION: "map-2",
  IN_PROGRESS: "rocket",
  DELIVERED: "trophy",
  PAUSED: "player-pause",
  ABANDONED: "archive",
};
/** Rangés comme une partie : en cours, puis ce qui se prépare, puis ce qui est derrière. */
const GROUPS = [
  { key: "now", statuses: ["IN_PROGRESS"] },
  { key: "next", statuses: ["EXPLORATION", "IDEA"] },
  { key: "aside", statuses: ["PAUSED", "ABANDONED"] },
  { key: "done", statuses: ["DELIVERED"] },
] as const satisfies ReadonlyArray<{ key: string; statuses: readonly ProjectStatus[] }>;

const toneOf = (status: ProjectStatus): JournalEntry["tone"] =>
  status === "DELIVERED"
    ? "fait"
    : status === "PAUSED" || status === "ABANDONED"
      ? "verrou"
      : "dispo";

/** La boîte à projets : cadrée avec ITIL 4, triée par score, un seul projet actif à la fois. */
export default async function ProjectsPage({
  searchParams,
}: PageProps<"/[locale]/coulisses/boussole/projets">) {
  const { filtre, voir } = await searchParams;
  const { dreams, projects } = await getCompass();
  const [t, tForm, messages, remove, copy, formCopy] = await Promise.all([
    getTranslations("coulisses.compass"),
    getTranslations("coulisses.form"),
    formMessages(),
    deleteCopy(),
    getTranslations("coulisses.compass.projects").then((tp) => journalCopy(tp("search"))),
    projectFormCopy(),
  ]);
  const filter = projectFilterFrom(filtre);
  const sorted = filterProjects(byScore(projects), filter);
  const dreamOptions = dreams.map(({ id, title }) => ({ id, title }));
  const category = (value: string) =>
    CATEGORIES.includes(value as Category) ? t(`projects.categories.${value as Category}`) : value;

  const sheet = (project: CompassProjectRecord) => (
    <Parchment
      image={IMAGE}
      title={project.title}
      tags={[
        {
          text: t(`projects.statuses.${project.status}`),
          tone: toneOf(project.status) === "dispo" ? undefined : toneOf(project.status),
        },
        ...(project.active ? [{ text: t("projects.active"), tone: "dispo" as const }] : []),
      ]}
      aside={category(project.category)}
      actions={
        <>
          <div className="duo-p">
            <form action={makeProjectActive}>
              <input type="hidden" name="id" value={project.active ? "" : project.id} />
              <SubmitButton
                className={project.active ? "btn" : "btn or"}
                shortcut="a"
                hint={t(project.active ? "projects.clearActive" : "projects.makeActive")}
                pendingLabel={messages.saving}
              >
                {t(project.active ? "projects.clearActive" : "projects.makeActive")}
              </SubmitButton>
            </form>
          </div>
          <EditPanel
            label={t("projects.edit")}
            eyebrow={t("tabs.projets")}
            title={project.title}
            image={IMAGE}
            closeLabel={tForm("closePanel")}
            wide
          >
            <ProjectForm
              copy={formCopy}
              submit={t("projects.form.save")}
              dreams={dreamOptions}
              messages={messages}
              project={project}
            />
          </EditPanel>
          <DeletePanel id={project.id} name={project.title} copy={remove} action={removeProject} />
        </>
      }
    >
      {project.description ? <p>{project.description}</p> : null}
      <Gain value={SCORE.format(projectScore(project))}>
        {t("projects.scoreOf")}
        <br />
        {t("projects.scores", {
          feasibility: String(project.feasibilityScore),
          impact: String(project.impactScore),
          revenue: String(project.revenueScore),
        })}
      </Gain>
      <ul>
        <li className="ligne">
          <Icon name="shield" />
          <span>{t("projects.itil", { done: String(itilProgress(project)) })}</span>
        </li>
        <li className="ligne">
          <Icon name="calendar" />
          <span>{t("projects.addedOn", { date: DATE.format(project.createdAt) })}</span>
        </li>
        {project.dreamId && project.dreamTitle ? (
          <li>
            <Link
              className="ligne"
              href={`/coulisses/boussole/reves?voir=${project.dreamId}` as Route}
            >
              <Icon name="star" />
              <span>{t("projects.dream", { title: project.dreamTitle })}</span>
            </Link>
          </li>
        ) : null}
        {project.fromSheet ? (
          <li className="ligne">
            <Icon name="archive" />
            <span>{t("projects.fromSheet")}</span>
          </li>
        ) : null}
      </ul>
      <Passage title={formCopy.target} text={project.target} />
      <Passage title={formCopy.metric} text={project.metric} />
      <Passage title={formCopy.notes} text={project.notes} />
      <Passage title={formCopy.dimensionLabels.dimOrga.label} text={project.dimOrga} />
      <Passage title={formCopy.dimensionLabels.dimInfo.label} text={project.dimInfo} />
      <Passage title={formCopy.dimensionLabels.dimPartners.label} text={project.dimPartners} />
      <Passage title={formCopy.dimensionLabels.dimFlux.label} text={project.dimFlux} />
      <Passage title={formCopy.svsDemand} text={project.svsDemand} />
      {project.valueChain.length > 0 ? (
        <>
          <h4>{formCopy.valueChain}</h4>
          <ol className="etapes">
            {project.valueChain.map((step) => (
              <li key={step.key}>
                <b>{formCopy.activities[step.key]}</b>
                {step.note ? ` : ${step.note}` : null}
              </li>
            ))}
          </ol>
        </>
      ) : null}
      <Passage title={formCopy.svsValue} text={project.svsValue} />
    </Parchment>
  );

  const add = (repeated = false) => (
    <AddPanel
      repeated={repeated}
      label={t("projects.addShort")}
      eyebrow={t("tabs.projets")}
      title={t("projects.add")}
      image={IMAGE}
      closeLabel={tForm("closePanel")}
      wide
    >
      <ProjectForm
        copy={formCopy}
        submit={t("projects.form.submit")}
        dreams={dreamOptions}
        messages={messages}
      />
    </AddPanel>
  );

  return (
    <Journal
      title={t("projects.title")}
      copy={copy}
      initial={linkedEntry(voir)}
      chapters={<NotebookChapters current="projets" />}
      tabs={
        <Tabs
          label={t("projects.filters.label")}
          items={PROJECT_FILTERS.map((key) => ({
            key,
            href:
              key === "all"
                ? "/coulisses/boussole/projets"
                : `/coulisses/boussole/projets?filtre=${key}`,
            label: t(`projects.filters.${key}`),
            count: filterProjects(projects, key).length,
            current: key === filter,
          }))}
        />
      }
      tools={add()}
      empty={
        <>
          <p>{projects.length === 0 ? t("projects.empty") : t("projects.emptyFilter")}</p>
          {add(true)}
        </>
      }
      groups={GROUPS.map((group) => {
        const list = sorted.filter((project) =>
          (group.statuses as readonly ProjectStatus[]).includes(project.status),
        );
        return {
          key: group.key,
          title: t(`projects.groups.${group.key}`),
          note: t("projects.count", { count: list.length }),
          entries: list.map((project) => ({
            id: project.id,
            tone: toneOf(project.status),
            boss: project.active,
            followed: project.active,
            icon: ICONS[project.status],
            title: project.title,
            notes: [
              { text: t(`projects.statuses.${project.status}`) },
              { text: category(project.category) },
            ],
            value: { text: SCORE.format(projectScore(project)), unit: "/ 10" },
            detail: sheet(project),
          })),
        };
      })}
    />
  );
}
