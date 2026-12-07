import { describe, expect, it } from "vitest";
import {
  daysLeft,
  filterTasks,
  groupByHorizon,
  isLate,
  isSoon,
  sortTasks,
  taskFilterFrom,
  taskStats,
  type TaskItem,
} from "./tasks";

const TODAY = "2026-12-07";

const task = (title: string, values: Partial<TaskItem> = {}): TaskItem => ({
  title,
  horizon: "SHORT",
  importance: 2,
  due: null,
  status: "TODO",
  createdAt: new Date(Date.UTC(2026, 10, 27)),
  ...values,
});

describe("échéances", () => {
  it("compte les jours restants, négatifs en cas de retard", () => {
    expect(daysLeft(task("a", { due: "2026-12-10" }), TODAY)).toBe(3);
    expect(daysLeft(task("a", { due: "2026-12-04" }), TODAY)).toBe(-3);
    expect(daysLeft(task("a"), TODAY)).toBeNull();
  });

  it("une tâche faite n'est jamais en retard", () => {
    expect(isLate(task("a", { due: "2026-12-01" }), TODAY)).toBe(true);
    expect(isLate(task("a", { due: "2026-12-01", status: "DONE" }), TODAY)).toBe(false);
    expect(isSoon(task("a", { due: "2026-12-09" }), TODAY)).toBe(true);
    expect(isSoon(task("a", { due: "2026-12-12" }), TODAY)).toBe(false);
  });
});

describe("sortTasks", () => {
  it("range les ouvertes d'abord, puis par importance, puis par échéance, sans date en dernier", () => {
    const sorted = sortTasks(
      [
        task("faite", { status: "DONE", importance: 1 }),
        task("basse", { importance: 4, due: "2026-12-08" }),
        task("critique sans date", { importance: 1 }),
        task("critique demain", { importance: 1, due: "2026-12-08" }),
        task("critique en retard", { importance: 1, due: "2026-12-01" }),
      ],
      TODAY,
    );
    expect(sorted.map((t) => t.title)).toEqual([
      "critique en retard",
      "critique demain",
      "critique sans date",
      "basse",
      "faite",
    ]);
  });
});

describe("taskStats et filtres", () => {
  const tasks = [
    task("retard", { due: "2026-12-01" }),
    task("semaine", { due: "2026-12-12", horizon: "MEDIUM" }),
    task("loin", { due: "2027-01-15", horizon: "LONG" }),
    task("sans horizon", { horizon: null }),
    task("faite", { status: "DONE", due: "2026-11-30" }),
  ];

  it("compte à faire, en retard, sous 7 jours et faites", () => {
    expect(taskStats(tasks, TODAY)).toEqual({ open: 4, late: 1, week: 1, done: 1 });
  });

  it("filtre par horizon, retard ou statut", () => {
    expect(filterTasks(tasks, "open", TODAY)).toHaveLength(4);
    expect(filterTasks(tasks, "MEDIUM", TODAY).map((t) => t.title)).toEqual(["semaine"]);
    expect(filterTasks(tasks, "late", TODAY).map((t) => t.title)).toEqual(["retard"]);
    expect(filterTasks(tasks, "done", TODAY).map((t) => t.title)).toEqual(["faite"]);
    expect(taskFilterFrom("LONG")).toBe("LONG");
    expect(taskFilterFrom("autre")).toBe("open");
  });

  it("groupe par horizon, ceux sans horizon à la fin", () => {
    const groups = groupByHorizon(filterTasks(tasks, "open", TODAY));
    expect(groups.map((g) => g.horizon)).toEqual(["SHORT", "MEDIUM", "LONG", null]);
  });
});
