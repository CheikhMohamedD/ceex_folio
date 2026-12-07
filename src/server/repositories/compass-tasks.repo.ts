import { ymd } from "@/lib/compass/dates";
import type { TaskHorizon, TaskItem, TaskStatus } from "@/lib/compass/tasks";
import { db } from "@/server/db";

/** Les tâches de la Boussole. */

export type TaskRecord = TaskItem & {
  id: string;
  notes: string | null;
  project: string | null;
  doneAt: Date | null;
};

export type TaskInput = {
  title: string;
  notes: string | null;
  horizon: TaskHorizon | null;
  importance: number;
  due: Date | null;
  status: TaskStatus;
  project: string | null;
};

const SELECT = {
  id: true,
  title: true,
  notes: true,
  horizon: true,
  importance: true,
  due: true,
  status: true,
  project: true,
  doneAt: true,
  createdAt: true,
} as const;

export async function listTasks(): Promise<TaskRecord[]> {
  const tasks = await db().compassTask.findMany({ select: SELECT, orderBy: { createdAt: "asc" } });
  return tasks.map((task) => ({ ...task, due: task.due ? ymd(task.due) : null }));
}

/** Les projets déjà utilisés, pour les proposer à la saisie. */
export async function listTaskProjects(): Promise<string[]> {
  const rows = await db().compassTask.findMany({
    where: { project: { not: null } },
    distinct: ["project"],
    select: { project: true },
    orderBy: { project: "asc" },
  });
  return rows.flatMap((row) => (row.project ? [row.project] : []));
}

/** La date de fin suit le statut : posée au passage à « fait », effacée sinon. */
function doneAt(status: TaskStatus, previous: Date | null): Date | null {
  return status === "DONE" ? (previous ?? new Date()) : null;
}

export async function createTask(data: TaskInput): Promise<void> {
  await db().compassTask.create({ data: { ...data, doneAt: doneAt(data.status, null) } });
}

export async function updateTask(id: string, data: TaskInput): Promise<void> {
  await db().$transaction(async (tx) => {
    const current = await tx.compassTask.findUniqueOrThrow({
      where: { id },
      select: { doneAt: true },
    });
    await tx.compassTask.update({
      where: { id },
      data: { ...data, doneAt: doneAt(data.status, current.doneAt) },
    });
  });
}

export async function setTaskDone(id: string, done: boolean): Promise<void> {
  await db().compassTask.update({
    where: { id },
    data: done ? { status: "DONE", doneAt: new Date() } : { status: "TODO", doneAt: null },
  });
}

export async function deleteTask(id: string): Promise<void> {
  await db().compassTask.delete({ where: { id } });
}
