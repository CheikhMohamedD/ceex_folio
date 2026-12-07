// @vitest-environment node
import { vi } from "vitest";
import { describeOwnerGuard, form, RECORD_ID } from "@/test/owner-guard";

const { requireOwner, writes } = vi.hoisted(() => ({ requireOwner: vi.fn(), writes: vi.fn() }));
vi.mock("@/server/owner", () => ({ requireOwner }));
vi.mock("next/cache", () => ({ refresh: vi.fn() }));
vi.mock("@/server/repositories/compass-entries.repo", () => ({
  createEntry: writes,
  deleteEntry: writes,
  moveEntry: writes,
  setEntryDone: writes,
  updateEntry: writes,
}));

const actions = await import("./entry-actions");

describeOwnerGuard(
  "la Boussole (contenu)",
  actions,
  [
    [
      "saveEntry",
      () =>
        actions.saveEntry(
          null,
          form({
            id: "",
            section: "AGENDA",
            group: "Matin",
            label: "05h30",
            title: "Fajr",
            body: "",
            extra: "",
            tone: "ACCENT",
          }),
        ),
    ],
    ["moveCompassEntry", () => actions.moveCompassEntry(form({ id: RECORD_ID, direction: "up" }))],
    ["toggleCompassEntry", () => actions.toggleCompassEntry(form({ id: RECORD_ID, done: "true" }))],
    ["removeCompassEntry", () => actions.removeCompassEntry(form({ id: RECORD_ID }))],
  ],
  { requireOwner, writes },
);
