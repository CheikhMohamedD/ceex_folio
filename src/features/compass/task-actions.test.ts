// @vitest-environment node
import { vi } from "vitest";
import { describeOwnerGuard, form, RECORD_ID } from "@/test/owner-guard";

const { requireOwner, writes } = vi.hoisted(() => ({ requireOwner: vi.fn(), writes: vi.fn() }));
vi.mock("@/server/owner", () => ({ requireOwner }));
vi.mock("next/cache", () => ({ refresh: vi.fn() }));
vi.mock("@/server/repositories/compass-tasks.repo", () => ({
  createTask: writes,
  deleteTask: writes,
  setTaskDone: writes,
  updateTask: writes,
}));

const actions = await import("./task-actions");

describeOwnerGuard(
  "la Boussole (tâches)",
  actions,
  [
    [
      "saveTask",
      () =>
        actions.saveTask(
          null,
          form({
            id: "",
            title: "Réunion go-live",
            notes: "",
            horizon: "SHORT",
            importance: "1",
            due: "2026-12-11",
            status: "TODO",
            project: "myCofina",
          }),
        ),
    ],
    ["toggleTask", () => actions.toggleTask(form({ id: RECORD_ID, done: "true" }))],
    ["removeTask", () => actions.removeTask(form({ id: RECORD_ID }))],
  ],
  { requireOwner, writes },
);
