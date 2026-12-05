// @vitest-environment node
import { vi } from "vitest";
import { describeOwnerGuard, form, RECORD_ID } from "@/test/owner-guard";

const { requireOwner, writes } = vi.hoisted(() => ({ requireOwner: vi.fn(), writes: vi.fn() }));
vi.mock("@/server/owner", () => ({ requireOwner }));
vi.mock("next/cache", () => ({ refresh: vi.fn() }));
vi.mock("@/server/repositories/compass.repo", () => ({
  createCompassProject: writes,
  createDream: writes,
  deleteCompassProject: writes,
  deleteDream: writes,
  setActiveCompassProject: writes,
  updateCompassProject: writes,
}));

const actions = await import("./actions");

describeOwnerGuard(
  "la Boussole",
  actions,
  [
    [
      "addDream",
      () => actions.addDream(null, form({ title: "Un rêve", description: "", horizon: "3Y" })),
    ],
    ["removeDream", () => actions.removeDream(form({ id: RECORD_ID }))],
    [
      "saveProject",
      () =>
        actions.saveProject(
          null,
          form({
            id: "",
            title: "Atelier",
            feasibilityScore: "3",
            impactScore: "5",
            itilStep: "4",
            dreamId: "",
          }),
        ),
    ],
    ["makeProjectActive", () => actions.makeProjectActive(form({ id: RECORD_ID }))],
    ["removeProject", () => actions.removeProject(form({ id: RECORD_ID }))],
  ],
  { requireOwner, writes },
);
