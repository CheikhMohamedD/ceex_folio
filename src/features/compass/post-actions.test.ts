// @vitest-environment node
import { describe, expect, it, vi } from "vitest";
import { describeOwnerGuard, form, RECORD_ID } from "@/test/owner-guard";

const { requireOwner, writes } = vi.hoisted(() => ({ requireOwner: vi.fn(), writes: vi.fn() }));
vi.mock("@/server/owner", () => ({ requireOwner }));
vi.mock("next/cache", () => ({ refresh: vi.fn() }));
vi.mock("@/server/repositories/compass-posts.repo", () => ({
  createPost: writes,
  deletePost: writes,
  updatePost: writes,
}));

const actions = await import("./post-actions");

const POST = {
  id: "",
  title: "Mon profil LinkedIn",
  pillar: "BUILD",
  lang: "FR",
  status: "SCHEDULED",
  date: "2026-12-09",
  body: "Texte",
  impressions: "",
  reactions: "",
  comments: "",
  followers: "",
};

describeOwnerGuard(
  "la Boussole (publications)",
  actions,
  [
    ["savePost", () => actions.savePost(null, form(POST))],
    ["removePost", () => actions.removePost(form({ id: RECORD_ID }))],
  ],
  { requireOwner, writes },
);

describe("savePost", () => {
  it("refuse un post programmé sans date", async () => {
    requireOwner.mockResolvedValue({ id: "owner", name: "Cheikh", image: null });
    writes.mockReset();
    expect(await actions.savePost(null, form({ ...POST, date: "" }))).toEqual({
      ok: false,
      error: "invalid",
    });
    expect(writes).not.toHaveBeenCalled();
  });
});
