// @vitest-environment node
import { vi } from "vitest";
import { describeOwnerGuard, form, RECORD_ID } from "@/test/owner-guard";

const { requireOwner, writes, findDreamMilestones } = vi.hoisted(() => ({
  requireOwner: vi.fn(),
  writes: vi.fn(),
  findDreamMilestones: vi.fn(async () => [{ text: "Premier client", done: false }]),
}));
vi.mock("@/server/owner", () => ({ requireOwner }));
vi.mock("next/cache", () => ({ refresh: vi.fn() }));
vi.mock("@/server/repositories/compass.repo", () => ({
  createCompassProject: writes,
  createDream: writes,
  deleteCompassProject: writes,
  deleteDream: writes,
  findDreamMilestones,
  setActiveCompassProject: writes,
  setDreamMilestones: writes,
  updateCompassProject: writes,
  updateDream: writes,
}));

const actions = await import("./actions");

const PROJECT = {
  id: "",
  title: "Atelier",
  description: "",
  target: "",
  category: "dev-tools",
  metric: "",
  status: "EXPLORATION",
  notes: "",
  dimOrga: "",
  dimInfo: "",
  dimPartners: "",
  dimFlux: "",
  svsDemand: "",
  svsValue: "",
  feasibilityScore: "3",
  impactScore: "5",
  revenueScore: "6",
  dreamId: "",
  valueChainOrder: "",
};

describeOwnerGuard(
  "la Boussole (rêves et projets)",
  actions,
  [
    [
      "saveDream",
      () =>
        actions.saveDream(
          null,
          form({
            id: "",
            title: "Un rêve",
            why: "",
            horizon: "3Y",
            obstacle: "",
            firstStep: "",
            milestones: "Lancer",
          }),
        ),
    ],
    ["toggleMilestone", () => actions.toggleMilestone(form({ id: RECORD_ID, index: "0" }))],
    ["removeDream", () => actions.removeDream(form({ id: RECORD_ID }))],
    ["saveProject", () => actions.saveProject(null, form(PROJECT))],
    ["makeProjectActive", () => actions.makeProjectActive(form({ id: RECORD_ID }))],
    ["removeProject", () => actions.removeProject(form({ id: RECORD_ID }))],
  ],
  { requireOwner, writes },
);
