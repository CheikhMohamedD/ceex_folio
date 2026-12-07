import { Check, Plus } from "lucide-react";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { DeleteForm, LINK_BUTTON } from "@/components/coulisses/delete-form";
import { FilterLinks } from "@/components/coulisses/filter-links";
import { formMessages } from "@/components/coulisses/form-messages";
import { CoulissesShell } from "@/components/coulisses/shell";
import { StatTiles } from "@/components/coulisses/stat-tiles";
import { signOut } from "@/features/auth/actions";
import { CompassTabs } from "@/features/compass/compass-tabs";
import { getCompassTasks } from "@/features/compass/queries";
import { removeTask, toggleTask } from "@/features/compass/task-actions";
import { TaskForm, type TaskFormCopy } from "@/features/compass/task-form";
import { parseYmd, shortDate, ymd } from "@/lib/compass/dates";
import {
  daysLeft,
  filterTasks,
  groupByHorizon,
  IMPORTANCE_LEVELS,
  isDone,
  isLate,
  isSoon,
  TASK_FILTERS,
  TASK_HORIZONS,
  TASK_STATUSES,
  taskFilterFrom,
  taskStats,
} from "@/lib/compass/tasks";
import type { TaskRecord } from "@/features/compass/queries";
import { cn } from "@/lib/cn";

export const instant = false;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations({ locale: "fr", namespace: "coulisses.compass.pages.tasks" });
  return { title: t("meta") };
}

const SHEET = "rounded-sheet border-[1.5px] border-ink bg-sheet";

/** Les tâches de la Boussole : chiffres, filtres, liste par horizon. */
export default async function TasksPage({
  searchParams,
}: PageProps<"/[locale]/coulisses/boussole/taches">) {
  const { owner, tasks, projects } = await getCompassTasks();
  const [t, tPage, tForm] = await Promise.all([
    getTranslations("coulisses.compass.tasks"),
    getTranslations("coulisses.compass.pages.tasks"),
    getTranslations("coulisses.form"),
  ]);
  const messages = await formMessages(tForm("saved"));
  const today = ymd();
  const filter = taskFilterFrom((await searchParams).filtre);
  const list = filterTasks(tasks, filter, today);
  const stats = taskStats(tasks, today);

  const copy: TaskFormCopy = {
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

  function dueLabel(task: TaskRecord): string {
    const date = task.due ? parseYmd(task.due) : null;
    const left = daysLeft(task, today);
    if (!date || left === null) return t("due.none");
    const label = shortDate(date);
    if (isDone(task)) return label;
    if (left < 0) return t("due.late", { date: label, days: String(-left) });
    if (left === 0) return t("due.today", { date: label });
    if (left === 1) return t("due.tomorrow", { date: label });
    return t("due.left", { date: label, days: String(left) });
  }

  function taskCard(task: TaskRecord) {
    const done = isDone(task);
    return (
      <li
        key={task.id}
        className={cn(
          `${SHEET} flex gap-2 py-2 pr-4 pl-1`,
          isLate(task, today) && "border-error",
          done && "opacity-70",
        )}
      >
        <form action={toggleTask}>
          <input type="hidden" name="id" value={task.id} />
          <input type="hidden" name="done" value={String(!done)} />
          <button
            type="submit"
            aria-pressed={done}
            aria-label={t(done ? "reopen" : "markDone", { title: task.title })}
            className="grid size-11 shrink-0 cursor-pointer place-items-center"
          >
            <span
              className={cn(
                "grid size-6 place-items-center rounded-[3px] border-[1.5px] border-ink",
                done && "bg-ink text-on-fill",
              )}
            >
              {done ? <Check size={16} strokeWidth={2} aria-hidden /> : null}
            </span>
          </button>
        </form>
        <div className="flex min-w-0 flex-1 flex-col gap-2 pt-2">
          <h3 className={cn("font-semibold wrap-break-word", done && "line-through")}>
            {task.title}
          </h3>
          {task.notes ? (
            <p className="line-clamp-2 text-sm wrap-break-word text-ink-soft">{task.notes}</p>
          ) : null}
          <ul className="flex flex-wrap gap-2">
            <li className="pill">{t(`importance.${String(task.importance) as "1"}`)}</li>
            <li
              className={cn(
                "pill",
                isLate(task, today) && "border-error text-error",
                isSoon(task, today) && "border-stamp-strong text-stamp-strong",
              )}
            >
              {dueLabel(task)}
            </li>
            {task.status === "IN_PROGRESS" ? (
              <li className="pill">{t("statuses.IN_PROGRESS")}</li>
            ) : null}
            {task.project ? <li className="pill">{task.project}</li> : null}
            {filter !== "open" && task.horizon ? (
              <li className="pill">{t(`horizons.${task.horizon}`)}</li>
            ) : null}
          </ul>
          <div className="flex flex-wrap items-start gap-x-6">
            <details className="min-w-0 flex-[1_1_100%] sm:flex-initial">
              <summary className={LINK_BUTTON}>{t("edit")}</summary>
              <div className="pt-3">
                <TaskForm
                  copy={copy}
                  submit={t("form.save")}
                  messages={messages}
                  projects={projects}
                  task={task}
                />
              </div>
            </details>
            <DeleteForm
              id={task.id}
              label={t("delete")}
              confirm={tForm("deleteConfirm")}
              action={removeTask}
            />
          </div>
        </div>
      </li>
    );
  }

  return (
    <CoulissesShell
      current="compass"
      ownerName={owner.name}
      signOut={signOut}
      title={tPage("title")}
      lead={tPage("lead")}
    >
      <CompassTabs current="tasks" />
      <StatTiles
        label={t("stats.label")}
        items={[
          { key: "open", value: stats.open, label: t("stats.open") },
          { key: "late", value: stats.late, label: t("stats.late"), alert: stats.late > 0 },
          { key: "week", value: stats.week, label: t("stats.week") },
          { key: "done", value: stats.done, label: t("stats.done") },
        ]}
      />
      <details className={SHEET}>
        <summary className={`${LINK_BUTTON} px-4 sm:px-6`}>
          <Plus size={20} strokeWidth={1.5} absoluteStrokeWidth aria-hidden />
          {t("add")}
        </summary>
        <div className="border-t border-rule p-4 sm:p-6">
          <TaskForm copy={copy} submit={t("form.submit")} messages={messages} projects={projects} />
        </div>
      </details>
      <section aria-labelledby="liste-taches" className="flex flex-col gap-6">
        <h2 id="liste-taches" className="sr-only">
          {t(`filters.${filter}`)}
        </h2>
        <FilterLinks
          label={t("filters.label")}
          items={TASK_FILTERS.map((key) => ({
            key,
            href:
              key === "open"
                ? "/coulisses/boussole/taches"
                : `/coulisses/boussole/taches?filtre=${key}`,
            label: t(`filters.${key}`),
            current: key === filter,
          }))}
        />
        {tasks.length === 0 ? (
          <p className="text-ink-soft">{t("empty")}</p>
        ) : list.length === 0 ? (
          <p className="text-ink-soft">{t("emptyFilter")}</p>
        ) : filter === "open" ? (
          groupByHorizon(list).map((group) => (
            <div key={group.horizon ?? "none"} className="flex flex-col gap-3">
              <h3 className="meta text-stamp-strong">
                {t("group", {
                  horizon: t(`horizons.${group.horizon ?? "none"}`),
                  count: String(group.tasks.length),
                })}
              </h3>
              <ul className="flex flex-col gap-3">{group.tasks.map(taskCard)}</ul>
            </div>
          ))
        ) : (
          <ul className="flex flex-col gap-3">{list.map(taskCard)}</ul>
        )}
      </section>
    </CoulissesShell>
  );
}
