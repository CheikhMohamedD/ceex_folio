import type { Route } from "next";
import { getTranslations } from "next-intl/server";
import Link from "next/link";
import { SubmitButton } from "@/components/coulisses/action-form";
import type { CoulissesIcon } from "@/components/coulisses/icon";
import { Icon } from "@/components/coulisses/icon";
import type { JournalGroup } from "@/components/coulisses/journal";
import { Gain, Parchment, Passage, type Tag } from "@/components/coulisses/parchment";
import { buildPrompt, framingFileName, type PromptCopy } from "@/lib/cheikh/framing";
import type { Verdict } from "@/lib/cheikh/gate";
import { nextTasks, ROADMAP_WEEKS, type RoadmapItem } from "@/lib/cheikh/roadmap";
import type { FramingSheetRecord } from "@/server/repositories/cheikh.repo";
import { checkRoadmapTask, parkSheetInCompass } from "./actions";
import { pdfDate, type PdfCopy } from "./pdf-copy";
import { SheetPdfButton } from "./sheet-pdf-button";

const IMAGE = "id";

/** La feuille de route : quatre semaines, trois étapes chacune. */
export async function roadmapGroups(tasks: readonly RoadmapItem[]): Promise<JournalGroup[]> {
  const [t, tForm] = await Promise.all([
    getTranslations("coulisses.cheikh.roadmap"),
    getTranslations("coulisses.form"),
  ]);
  const next = nextTasks(tasks, 1)[0];
  return Array.from({ length: ROADMAP_WEEKS }, (_, index) => {
    const week = String(index + 1) as "1";
    const list = tasks.filter((task) => task.week === index + 1);
    const done = list.filter((task) => task.done).length;
    return {
      key: `semaine-${week}`,
      title: t(`weeks.${week}.title`),
      note: t("weekDone", { done: String(done), total: String(list.length) }),
      entries: list.map((task) => ({
        id: task.id,
        tone: task.done ? "fait" : "dispo",
        icon: task.done ? "check" : "flag-3",
        followed: task.id === next?.id,
        title: task.label,
        notes: [{ text: t(`weeks.${week}.label`) }],
        detail: (
          <Parchment
            image={IMAGE}
            title={task.label}
            tags={[
              {
                text: t(task.done ? "stateDone" : "stateOpen"),
                tone: task.done ? "fait" : "dispo",
              },
            ]}
            aside={t(`weeks.${week}.label`)}
            actions={
              <div className="duo-p">
                <form action={checkRoadmapTask}>
                  <input type="hidden" name="id" value={task.id} />
                  <input type="hidden" name="done" value={String(!task.done)} />
                  <SubmitButton
                    className={task.done ? "btn" : "btn or"}
                    shortcut="a"
                    hint={t(task.done ? "uncheck" : "check")}
                    pendingLabel={tForm("saving")}
                    sound={task.done ? "retour" : "acquis"}
                  >
                    {t(task.done ? "uncheck" : "check")}
                  </SubmitButton>
                </form>
              </div>
            }
          >
            <Gain value={`${done}/${list.length}`}>
              {t("weekProgress")}
              <br />
              {t(`weeks.${week}.title`)}
            </Gain>
            <p>{t("lead")}</p>
          </Parchment>
        ),
      })),
    };
  });
}

/** Les bugs de l'outil d'origine : gravité, et hypothèse tant que tu ne l'as pas confirmé. */
const BUGS = [
  { id: 1, severity: "crit", hypothesis: true },
  { id: 2, severity: "crit", hypothesis: true },
  { id: 3, severity: "high", hypothesis: false },
  { id: 4, severity: "high", hypothesis: false },
  { id: 5, severity: "high", hypothesis: false },
  { id: 6, severity: "low", hypothesis: false },
  { id: 7, severity: "low", hypothesis: false },
] as const;
const SEVERITIES = ["crit", "high", "low"] as const;
const SEVERITY_TONE = { crit: "tard", high: "dispo", low: undefined } as const;

const bugCode = (id: number) => `BUG-${String(id).padStart(2, "0")}`;

/** Le changelog : les bugs connus, par gravité, et leur correctif. */
export async function bugGroups(): Promise<JournalGroup[]> {
  const t = await getTranslations("coulisses.cheikh.bugs");
  return SEVERITIES.map((severity) => ({
    key: severity,
    title: t(`groups.${severity}`),
    entries: BUGS.filter((bug) => bug.severity === severity).map((bug) => {
      const key = String(bug.id) as "1";
      return {
        id: `bug-${bug.id}`,
        tone: "dispo",
        icon: "bug",
        title: t(`items.${key}.title`),
        notes: [{ text: bugCode(bug.id) }, ...(bug.hypothesis ? [{ text: t("hypothesis") }] : [])],
        detail: (
          <Parchment
            image={IMAGE}
            title={t(`items.${key}.title`)}
            tags={[
              { text: t(`severity.${severity}`), tone: SEVERITY_TONE[severity] },
              ...(bug.hypothesis ? [{ text: t("hypothesis"), tone: "prop" as const }] : []),
            ]}
            aside={bugCode(bug.id)}
          >
            <Passage title={t("patch")} text={t(`items.${key}.patch`)} />
            {bug.hypothesis ? <p>{t("hypothesisText")}</p> : null}
          </Parchment>
        ),
      };
    }),
  }));
}

/** La boucle du bâtisseur, en huit étapes ; `branch` dit où chacune renvoie. */
type LoopStep = { id: number; icon: CoulissesIcon; branch?: "no" | "fix" | "back" };
const STEPS: readonly LoopStep[] = [
  { id: 1, icon: "bulb" },
  { id: 2, icon: "filter", branch: "no" },
  { id: 3, icon: "target", branch: "fix" },
  { id: 4, icon: "message-circle", branch: "fix" },
  { id: 5, icon: "pencil", branch: "fix" },
  { id: 6, icon: "rocket", branch: "fix" },
  { id: 7, icon: "eye", branch: "fix" },
  { id: 8, icon: "repeat", branch: "back" },
];

export async function loopGroups(): Promise<JournalGroup[]> {
  const t = await getTranslations("coulisses.cheikh.loop");
  return [
    {
      key: "boucle",
      title: t("title"),
      note: t("count", { count: String(STEPS.length) }),
      entries: STEPS.map((step) => {
        const key = String(step.id) as "2";
        return {
          id: `etape-${step.id}`,
          tone: step.branch === "no" || step.branch === "back" ? "fait" : "dispo",
          boss: step.branch === "no",
          icon: step.icon,
          title: t(`steps.${key}.title`),
          notes: [{ text: t("step", { step: key }) }],
          detail: (
            <Parchment
              image={IMAGE}
              title={t(`steps.${key}.title`)}
              tags={[{ text: t("step", { step: key }), tone: "dispo" }]}
            >
              <p>{t(`steps.${key}.text`)}</p>
              {step.branch ? (
                <Passage title={t(`branch.${step.branch}`)} text={t(`steps.${key}.side`)} />
              ) : null}
            </Parchment>
          ),
        };
      }),
    },
  ];
}

const VERDICT_LOOK: Record<Verdict, { tone: Tag["tone"]; icon: CoulissesIcon }> = {
  NONE: { tone: "verrou", icon: "clock" },
  PARK: { tone: "dispo", icon: "archive" },
  VALIDATE: { tone: "tard", icon: "message-circle" },
  CUT: { tone: "tard", icon: "eraser" },
  GO: { tone: "fait", icon: "rocket" },
};

type SheetGroupsProps = {
  sheets: readonly FramingSheetRecord[];
  tasks: ReadonlyArray<{ label: string; done: boolean }>;
  promptCopy: PromptCopy;
  pdfCopy: PdfCopy;
};

/** L'historique : chaque export laisse une fiche, avec le verdict du sas. */
export async function sheetGroups({
  sheets,
  tasks,
  promptCopy,
  pdfCopy,
}: SheetGroupsProps): Promise<JournalGroup[]> {
  const [t, tForm] = await Promise.all([
    getTranslations("coulisses.cheikh.history"),
    getTranslations("coulisses.form"),
  ]);
  return [
    {
      key: "fiches",
      title: t("title"),
      note: t("count", { count: sheets.length }),
      entries: sheets.map((sheet) => {
        const { goal, problem, audience, context, constraints, successCriterion } = sheet;
        const values = { goal, problem, audience, context, constraints, successCriterion };
        const look = VERDICT_LOOK[sheet.verdict];
        const verdict = pdfCopy.verdicts[sheet.verdict];
        const title = sheet.gateName ?? goal;
        return {
          id: sheet.id,
          tone: sheet.verdict === "GO" ? "fait" : sheet.verdict === "NONE" ? "verrou" : "dispo",
          icon: look.icon,
          title,
          notes: [{ text: verdict.title }, { text: pdfDate(sheet.createdAt) }],
          detail: (
            <Parchment
              image={IMAGE}
              title={title}
              tags={[{ text: verdict.title, tone: look.tone }]}
              aside={t("created", { date: pdfDate(sheet.createdAt) })}
              actions={
                <>
                  <div className="duo-p">
                    <SheetPdfButton
                      data={{
                        values,
                        gateName: sheet.gateName,
                        answers: sheet.gateAnswers,
                        verdict: sheet.verdict,
                        prompt: buildPrompt(values, promptCopy),
                        date: pdfDate(sheet.createdAt),
                        tasks,
                        copy: pdfCopy,
                      }}
                      fileName={framingFileName(goal, sheet.createdAt)}
                      label={t("download")}
                      pendingLabel={t("downloading")}
                      failedLabel={t("downloadFailed")}
                    />
                  </div>
                  {sheet.compassProjectId ? (
                    <div className="duo-p">
                      <Link
                        className="btn"
                        href={`/coulisses/boussole/projets?voir=${sheet.compassProjectId}` as Route}
                      >
                        <Icon name="target" />
                        {t("openCompass")}
                      </Link>
                    </div>
                  ) : sheet.verdict === "PARK" ? (
                    <div className="duo-p">
                      <form action={parkSheetInCompass}>
                        <input type="hidden" name="id" value={sheet.id} />
                        <SubmitButton pendingLabel={tForm("saving")} sound="valide">
                          <Icon name="archive" />
                          {t("park")}
                        </SubmitButton>
                      </form>
                    </div>
                  ) : null}
                </>
              }
            >
              <p>{verdict.text}</p>
              <Passage title={pdfCopy.fields.goal} text={goal} />
              <Passage title={pdfCopy.fields.problem} text={problem} />
              <Passage title={pdfCopy.fields.audience} text={audience} />
              <Passage title={pdfCopy.fields.context} text={context} />
              <Passage title={pdfCopy.fields.constraints} text={constraints} />
              <Passage title={pdfCopy.fields.successCriterion} text={successCriterion} />
            </Parchment>
          ),
        };
      }),
    },
  ];
}
