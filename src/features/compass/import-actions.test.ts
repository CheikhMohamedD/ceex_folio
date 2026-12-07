// @vitest-environment node
import { describe, expect, it, vi } from "vitest";
import { describeOwnerGuard } from "@/test/owner-guard";

const { requireOwner, writes } = vi.hoisted(() => ({ requireOwner: vi.fn(), writes: vi.fn() }));
vi.mock("@/server/owner", () => ({ requireOwner }));
vi.mock("next/cache", () => ({ refresh: vi.fn() }));
vi.mock("@/server/repositories/compass-import.repo", () => ({ importCompass: writes }));

const actions = await import("./import-actions");

function upload(content: string): FormData {
  const data = new FormData();
  data.set("file", new File([content], "boussole-sauvegarde.json", { type: "application/json" }));
  return data;
}

const EXPORT = JSON.stringify({
  app: "boussole-du-fondateur",
  version: 3,
  tasks: [{ id: "task_a", title: "Tâche" }],
});

describeOwnerGuard(
  "la Boussole (import)",
  actions,
  [["importCompassExport", () => actions.importCompassExport(null, upload(EXPORT))]],
  { requireOwner, writes },
);

describe("importCompassExport", () => {
  it("refuse un fichier vide, illisible ou qui n'est pas un export de la Boussole", async () => {
    requireOwner.mockResolvedValue({ id: "owner", name: "Cheikh", image: null });
    writes.mockReset();
    expect(await actions.importCompassExport(null, new FormData())).toEqual({
      ok: false,
      error: "file",
    });
    expect(await actions.importCompassExport(null, upload("{pas du json"))).toEqual({
      ok: false,
      error: "format",
    });
    expect(await actions.importCompassExport(null, upload('{"autre":1}'))).toEqual({
      ok: false,
      error: "format",
    });
    expect(writes).not.toHaveBeenCalled();
  });
});
