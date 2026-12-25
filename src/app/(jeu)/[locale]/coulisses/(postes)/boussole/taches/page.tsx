import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { SubmitButton } from "@/components/coulisses/action-form";
import { AddPanel, EditPanel } from "@/components/coulisses/add-panel";
import { Tabs } from "@/components/coulisses/chapters";
import { deleteCopy } from "@/components/coulisses/delete-copy";
import { DeletePanel } from "@/components/coulisses/delete-panel";
import { formMessages } from "@/components/coulisses/form-messages";
import type { CoulissesIcon } from "@/components/coulisses/icon";
import { Journal } from "@/components/coulisses/journal";
import { journalCopy, linkedEntry } from "@/components/coulisses/journal-copy";
import { Gain, Parchment } from "@/components/coulisses/parchment";
import { taskFormCopy } from "@/features/compass/copy";
import { NotebookChapters } from "@/features/compass/notebook-chapters";
import { getCompassTasks, type TaskRecord } from "@/features/compass/queries";
import { removeTask, toggleTask } from "@/features/compass/task-actions";
import { TaskForm } from "@/features/compass/task-form";
import { parseYmd, shortDate, ymd } from "@/lib/compass/dates";
import {
  daysLeft,
  filterTasks,
  groupByHorizon,
  isDone,
  isLate,
  TASK_FILTERS,
  taskFilterFrom,
} from "@/lib/compass/tasks";

export const instant = false;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations({ locale: "fr", namespace: "coulisses.compass.pages.tasks" });
  return { title: t("meta") };
}

const IMAGE = "ops";
/** Plus c'est important, plus l'icône brûle. */
const ICONS: Record<number, CoulissesIcon> = {
  1: "flame",
  2: "bolt",
  3: "circle-dot",
  4: "clock",
};

/** Les tâches : le court terme d'abord, sans perdre de vue le long terme. */
export default async function TasksPage({
  searchParams,
}: PageProps<"/[locale]/coulisses/boussole/taches">) {
  const { filtre, voir } = await searchParams;
  const { tasks, projects } = await getCompassTasks();
  const [t, tPage, tForm, messages, remove, formCopy] = await Promise.all([
    getTranslations("coulisses.compass.tasks"),
    getTranslations("coulisses.compass.pages.tasks"),
    getTranslations("coulisses.form"),
    formMessages(),
    deleteCopy(),
    taskFormCopy(),
  ]);
  const today = ymd();
  const filter = taskFilterFrom(filtre);
  const list = filterTasks(tasks, filter, today);

  const due = (task: TaskRecord): string => {
    const date = task.due ? parseYmd(task.due) : null;
    const left = daysLeft(task, today);
    if (!date || left === null) return t("due.none");
    const label = shortDate(date);
    if (isDone(task)) return label;
    if (left < 0) return t("due.late", { date: label, days: String(-left) });
    if (left === 0) return t("due.today", { date: label });
    if (left === 1) return t("due.tomorrow", { date: label });
    return t("due.left", { date: label, days: String(left) });
  };
  const importance = (task: TaskRecord) => t(`importance.${String(task.importance) as "1"}`);

  const sheet = (task: TaskRecord) => {
    const done = isDone(task);
    const left = daysLeft(task, today);
    return (
      <Parchment
        image={IMAGE}
        title={task.title}
        tags={[
          { text: t(`statuses.${task.status}`), tone: done ? "fait" : "dispo" },
          { text: importance(task) },
        ]}
        aside={task.project ?? undefined}
        actions={
          <>
            <div className="duo-p">
              <form action={toggleTask}>
                <input type="hidden" name="id" value={task.id} />
                <input type="hidden" name="done" value={String(!done)} />
                <SubmitButton
                  className={done ? "btn" : "btn or"}
                  shortcut="a"
                  hint={t(done ? "reopenShort" : "finish")}
                  pendingLabel={messages.saving}
                  sound={done ? "retour" : "acquis"}
                >
                  {t(done ? "reopenShort" : "finish")}
                </SubmitButton>
              </form>
            </div>
            <EditPanel
              label={t("edit")}
              eyebrow={tPage("title")}
              title={task.title}
              image={IMAGE}
              closeLabel={tForm("closePanel")}
            >
              <TaskForm
                copy={formCopy}
                submit={t("form.save")}
                messages={messages}
                projects={projects}
                task={task}
              />
            </EditPanel>
            <DeletePanel id={task.id} name={task.title} copy={remove} action={removeTask} />
          </>
        }
      >
        <Gain value={left === null || done ? "—" : left < 0 ? `+${-left}` : String(left)}>
          {t(left !== null && left < 0 && !done ? "daysLate" : "daysLeft")}
          <br />
          {due(task)}
        </Gain>
        {task.notes ? <p className="brut">{task.notes}</p> : null}
        <p>{t(`horizons.${task.horizon ?? "none"}`)}</p>
      </Parchment>
    );
  };

  const groups =
    filter === "done"
      ? [{ horizon: null, tasks: list, title: t("filters.done") }]
      : groupByHorizon(list).map((group) => ({
          ...group,
          title: t(`horizons.${group.horizon ?? "none"}`),
        }));

  const add = (repeated = false) => (
    <AddPanel
      repeated={repeated}
      label={t("addShort")}
      eyebrow={tPage("title")}
      title={t("add")}
      image={IMAGE}
      closeLabel={tForm("closePanel")}
    >
      <TaskForm copy={formCopy} submit={t("form.submit")} messages={messages} projects={projects} />
    </AddPanel>
  );

  return (
    <Journal
      title={tPage("title")}
      copy={await journalCopy(t("search"))}
      initial={linkedEntry(voir)}
      chapters={<NotebookChapters current="taches" />}
      tabs={
        <Tabs
          label={t("filters.label")}
          items={TASK_FILTERS.map((key) => ({
            key,
            href:
              key === "open"
                ? "/coulisses/boussole/taches"
                : `/coulisses/boussole/taches?filtre=${key}`,
            label: t(`filters.${key}`),
            count: filterTasks(tasks, key, today).length,
            current: key === filter,
          }))}
        />
      }
      tools={add()}
      empty={
        <>
          <p>{tasks.length === 0 ? t("empty") : t("emptyFilter")}</p>
          {add(true)}
        </>
      }
      groups={groups.map((group) => ({
        key: group.horizon ?? "none",
        title: group.title,
        note: t("count", { count: group.tasks.length }),
        entries: group.tasks.map((task) => {
          const left = daysLeft(task, today);
          return {
            id: task.id,
            tone: isDone(task) ? "fait" : "dispo",
            icon: isDone(task) ? "check" : (ICONS[task.importance] ?? "circle-dot"),
            title: task.title,
            notes: [
              { text: importance(task) },
              { text: due(task), late: isLate(task, today) },
              ...(task.project ? [{ text: task.project }] : []),
            ],
            value:
              left === null || isDone(task)
                ? undefined
                : { text: left < 0 ? `+${-left}` : String(left), unit: "J" },
            detail: sheet(task),
          };
        }),
      }))}
    />
  );
}
