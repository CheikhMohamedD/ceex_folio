import type { Metadata, Route } from "next";
import { getTranslations } from "next-intl/server";
import Link from "next/link";
import { AddPanel, EditPanel } from "@/components/coulisses/add-panel";
import { deleteCopy } from "@/components/coulisses/delete-copy";
import { DeletePanel } from "@/components/coulisses/delete-panel";
import { formMessages } from "@/components/coulisses/form-messages";
import { Icon } from "@/components/coulisses/icon";
import { Journal } from "@/components/coulisses/journal";
import { journalCopy, linkedEntry } from "@/components/coulisses/journal-copy";
import { Panel } from "@/components/coulisses/panel";
import { Gain, Parchment, Passage } from "@/components/coulisses/parchment";
import { removeDream, toggleMilestone } from "@/features/compass/actions";
import { dreamFormCopy } from "@/features/compass/copy";
import { DreamForm } from "@/features/compass/dream-form";
import { ImportForm } from "@/features/compass/import-form";
import { NotebookChapters } from "@/features/compass/notebook-chapters";
import { getCompass, type DreamRecord } from "@/features/compass/queries";
import { dreamProgress, HORIZONS, type Horizon } from "@/lib/compass/compass";

export const instant = false;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations({ locale: "fr", namespace: "coulisses.compass.tabs" });
  return { title: t("reves") };
}

const IMAGE = "voyages";

/** Les rêves, rangés par horizon : chacun se rapproche jalon après jalon. */
export default async function DreamsPage({
  searchParams,
}: PageProps<"/[locale]/coulisses/boussole/reves">) {
  const { voir } = await searchParams;
  const { dreams, projects } = await getCompass();
  const [t, tForm, messages, remove, formCopy] = await Promise.all([
    getTranslations("coulisses.compass"),
    getTranslations("coulisses.form"),
    formMessages(),
    deleteCopy(),
    dreamFormCopy(),
  ]);
  const horizons = [
    ...HORIZONS,
    ...new Set(
      dreams
        .map((dream) => dream.horizon)
        .filter((horizon) => !HORIZONS.includes(horizon as Horizon)),
    ),
  ];
  const horizonLabel = (horizon: string) =>
    HORIZONS.includes(horizon as Horizon) ? t(`dreams.horizons.${horizon as Horizon}`) : horizon;

  const sheet = (dream: DreamRecord) => {
    const done = dream.milestones.filter((milestone) => milestone.done).length;
    const linked = projects.filter((project) => project.dreamId === dream.id);
    return (
      <Parchment
        image={IMAGE}
        title={dream.title}
        tags={[{ text: horizonLabel(dream.horizon), tone: "dispo" }]}
        aside={t("dreams.projects", { count: dream.projects })}
        actions={
          <>
            <EditPanel
              label={t("dreams.edit")}
              eyebrow={t("tabs.reves")}
              title={dream.title}
              image={IMAGE}
              closeLabel={tForm("closePanel")}
            >
              <DreamForm
                copy={formCopy}
                submit={t("dreams.form.save")}
                messages={messages}
                dream={dream}
              />
            </EditPanel>
            <DeletePanel
              id={dream.id}
              name={dream.title}
              copy={remove}
              text={t("dreams.deleteHint")}
              action={removeDream}
            />
          </>
        }
      >
        {dream.why ? <p className="brut">{dream.why}</p> : null}
        {dream.milestones.length > 0 ? (
          <Gain value={`${dreamProgress(dream.milestones)} %`}>
            {t("dreams.accomplished")}
            <br />
            {t("dreams.milestones", {
              done: String(done),
              total: String(dream.milestones.length),
            })}
          </Gain>
        ) : null}
        <h4>{t("dreams.milestonesTitle")}</h4>
        {dream.milestones.length === 0 ? (
          <p>{t("dreams.noMilestones")}</p>
        ) : (
          <ul>
            {dream.milestones.map((milestone, index) => (
              <li key={`${index}-${milestone.text}`} className={milestone.done ? "ok" : undefined}>
                <form action={toggleMilestone}>
                  <input type="hidden" name="id" value={dream.id} />
                  <input type="hidden" name="index" value={index} />
                  <button type="submit" aria-pressed={milestone.done} data-sound="acquis">
                    <Icon name={milestone.done ? "check" : "circle-dot"} />
                    {milestone.text}
                  </button>
                </form>
              </li>
            ))}
          </ul>
        )}
        <Passage title={t("dreams.firstStep")} text={dream.firstStep} />
        <Passage title={t("dreams.obstacle")} text={dream.obstacle} />
        {linked.length > 0 ? (
          <>
            <h4>{t("dreams.leadsTo")}</h4>
            <ul>
              {linked.map((project) => (
                <li key={project.id}>
                  <Link
                    className="ligne"
                    href={`/coulisses/boussole/projets?voir=${project.id}` as Route}
                  >
                    <Icon name="target" />
                    <span>{project.title}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </>
        ) : null}
      </Parchment>
    );
  };

  const add = (repeated = false) => (
    <AddPanel
      repeated={repeated}
      label={t("dreams.addShort")}
      eyebrow={t("tabs.reves")}
      title={t("dreams.add")}
      image={IMAGE}
      closeLabel={tForm("closePanel")}
    >
      <DreamForm copy={formCopy} submit={t("dreams.form.submit")} messages={messages} />
    </AddPanel>
  );

  return (
    <Journal
      title={t("tabs.reves")}
      copy={await journalCopy(t("dreams.search"))}
      initial={linkedEntry(voir)}
      chapters={<NotebookChapters current="reves" />}
      tools={
        <>
          <Panel
            trigger={
              <>
                <Icon name="upload" />
                {t("import.trigger")}
              </>
            }
            eyebrow={t("tabs.reves")}
            title={t("import.title")}
            closeLabel={tForm("closePanel")}
          >
            <ImportForm
              lead={t("import.lead")}
              copy={{
                file: t("import.file"),
                choose: t("import.choose"),
                submit: t("import.submit"),
                pending: t("import.pending"),
                cancel: t("import.close"),
                errors: { file: t("import.errors.file"), format: t("import.errors.format") },
                done: t.raw("import.done") as string,
              }}
            />
          </Panel>
          {add()}
        </>
      }
      empty={
        <>
          <p>{t("dreams.empty")}</p>
          {add(true)}
        </>
      }
      groups={horizons.map((horizon) => {
        const list = dreams.filter((dream) => dream.horizon === horizon);
        return {
          key: horizon,
          title: horizonLabel(horizon),
          note: t("dreams.count", { count: list.length }),
          entries: list.map((dream) => {
            const value = dreamProgress(dream.milestones);
            return {
              id: dream.id,
              tone: dream.milestones.length > 0 && value === 100 ? "fait" : "dispo",
              icon: "star" as const,
              title: dream.title,
              notes: [{ text: t("dreams.projects", { count: dream.projects }) }],
              value: dream.milestones.length > 0 ? { text: String(value), unit: "%" } : undefined,
              detail: sheet(dream),
            };
          }),
        };
      })}
    />
  );
}
