import { daysBetween, ymd } from "./dates";

/**
 * Les tâches de la Boussole : un horizon, une importance de 1 (critique) à 4 (basse),
 * une échéance. Le court terme d'abord, sans perdre de vue le long terme.
 */
export const TASK_HORIZONS = ["SHORT", "MEDIUM", "LONG"] as const;
export type TaskHorizon = (typeof TASK_HORIZONS)[number];

export const TASK_STATUSES = ["TODO", "IN_PROGRESS", "DONE"] as const;
export type TaskStatus = (typeof TASK_STATUSES)[number];

export const IMPORTANCE_LEVELS = [1, 2, 3, 4] as const;

export type TaskItem = {
  title: string;
  horizon: TaskHorizon | null;
  importance: number;
  /** « AAAA-MM-JJ », ou null : date à préciser. */
  due: string | null;
  status: TaskStatus;
  createdAt: Date;
};

export const isDone = (task: Pick<TaskItem, "status">) => task.status === "DONE";

/** Jours restants avant l'échéance (négatif : en retard), ou null sans échéance. */
export function daysLeft(task: Pick<TaskItem, "due">, today = ymd()): number | null {
  return task.due ? daysBetween(today, task.due) : null;
}

export function isLate(task: Pick<TaskItem, "due" | "status">, today = ymd()): boolean {
  const left = daysLeft(task, today);
  return !isDone(task) && left !== null && left < 0;
}

/** Échéance proche : dans les trois jours, pour une tâche ouverte. */
export function isSoon(task: Pick<TaskItem, "due" | "status">, today = ymd()): boolean {
  const left = daysLeft(task, today);
  return !isDone(task) && left !== null && left >= 0 && left <= 3;
}

/**
 * Les tâches ouvertes d'abord, puis par importance, puis par échéance (les tâches sans
 * date en dernier), puis par ancienneté.
 */
export function sortTasks<T extends TaskItem>(tasks: readonly T[], today = ymd()): T[] {
  return [...tasks].sort((a, b) => {
    if (isDone(a) !== isDone(b)) return isDone(a) ? 1 : -1;
    if (a.importance !== b.importance) return a.importance - b.importance;
    const da = daysLeft(a, today);
    const db = daysLeft(b, today);
    if (da !== db) {
      if (da === null) return 1;
      if (db === null) return -1;
      return da - db;
    }
    return a.createdAt.getTime() - b.createdAt.getTime();
  });
}

export type TaskStats = { open: number; late: number; week: number; done: number };

export function taskStats(tasks: readonly TaskItem[], today = ymd()): TaskStats {
  const open = tasks.filter((task) => !isDone(task));
  return {
    open: open.length,
    late: tasks.filter((task) => isLate(task, today)).length,
    week: open.filter((task) => {
      const left = daysLeft(task, today);
      return left !== null && left >= 0 && left <= 7;
    }).length,
    done: tasks.length - open.length,
  };
}

export const TASK_FILTERS = ["open", "SHORT", "MEDIUM", "LONG", "late", "done"] as const;
export type TaskFilter = (typeof TASK_FILTERS)[number];

export function taskFilterFrom(value: unknown): TaskFilter {
  return TASK_FILTERS.find((filter) => filter === value) ?? "open";
}

export function filterTasks<T extends TaskItem>(
  tasks: readonly T[],
  filter: TaskFilter,
  today = ymd(),
): T[] {
  const list =
    filter === "done"
      ? tasks.filter(isDone)
      : filter === "late"
        ? tasks.filter((task) => isLate(task, today))
        : tasks.filter((task) => !isDone(task) && (filter === "open" || task.horizon === filter));
  return sortTasks(list, today);
}

/** Les tâches ouvertes rangées par horizon ; celles sans horizon à la fin. */
export function groupByHorizon<T extends TaskItem>(
  tasks: readonly T[],
): Array<{ horizon: TaskHorizon | null; tasks: T[] }> {
  return [...TASK_HORIZONS, null]
    .map((horizon) => ({ horizon, tasks: tasks.filter((task) => task.horizon === horizon) }))
    .filter((group) => group.tasks.length > 0);
}
