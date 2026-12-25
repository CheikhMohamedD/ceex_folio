// @vitest-environment node
import { describe, expect, it, vi } from "vitest";
import { describeOwnerGuard, form, RECORD_ID } from "@/test/owner-guard";

const { requireOwner, writes } = vi.hoisted(() => ({ requireOwner: vi.fn(), writes: vi.fn() }));
vi.mock("@/server/owner", () => ({ requireOwner }));
vi.mock("next/cache", () => ({ refresh: vi.fn() }));
vi.mock("@/server/repositories/cheikh.repo", () => ({
  createFramingSheet: writes,
  parkFramingSheet: writes,
  resetRoadmap: writes,
  setRoadmapTask: writes,
}));

const actions = await import("./actions");

const sheet = {
  goal: "Un écran",
  problem: "Du papier",
  audience: "Un gérant",
  context: "Au poulailler",
  constraints: "Hors ligne",
  successCriterion: "7 jours de suite",
  gateName: "",
  gateAnswers: [true, true, true, true],
};

describeOwnerGuard(
  "Cheikh 2.0",
  actions,
  [
    ["toggleRoadmapTask", () => actions.toggleRoadmapTask(RECORD_ID, true)],
    ["checkRoadmapTask", () => actions.checkRoadmapTask(form({ id: RECORD_ID, done: "true" }))],
    ["resetRoadmapTasks", () => actions.resetRoadmapTasks()],
    ["saveFramingSheet", () => actions.saveFramingSheet(sheet)],
    ["parkSheetInCompass", () => actions.parkSheetInCompass(form({ id: RECORD_ID }))],
  ],
  { requireOwner, writes },
);

describe("saveFramingSheet", () => {
  it("recalcule le verdict du sas au lieu de le croire", async () => {
    requireOwner.mockResolvedValue({ id: "owner", name: "Cheikh", image: null });
    writes.mockResolvedValue({ id: RECORD_ID });
    await actions.saveFramingSheet({
      ...sheet,
      gateAnswers: [false, true, true, true],
      verdict: "GO",
    });
    expect(writes).toHaveBeenCalledWith(
      expect.objectContaining({ verdict: "PARK", gateName: null }),
    );
  });

  it("refuse une fiche incomplète", async () => {
    requireOwner.mockResolvedValue({ id: "owner", name: "Cheikh", image: null });
    writes.mockReset();
    const result = await actions.saveFramingSheet({ goal: "Un écran", gateAnswers: [] });
    expect(result).toEqual({ ok: false });
    expect(writes).not.toHaveBeenCalled();
  });
});
