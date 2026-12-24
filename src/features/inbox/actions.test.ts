// @vitest-environment node
import { vi } from "vitest";
import { describeOwnerGuard, form, RECORD_ID } from "@/test/owner-guard";

const { requireOwner, writes } = vi.hoisted(() => ({ requireOwner: vi.fn(), writes: vi.fn() }));
vi.mock("@/server/owner", () => ({ requireOwner }));
vi.mock("next/cache", () => ({ refresh: vi.fn() }));
vi.mock("@/server/repositories/client-requests.repo", () => ({ setClientRequestStatus: writes }));

const actions = await import("./actions");

describeOwnerGuard(
  "la boîte des demandes",
  actions,
  [
    [
      "changeRequestStatus",
      () => actions.changeRequestStatus(null, form({ id: RECORD_ID, status: "WON" })),
    ],
    ["moveRequest", () => actions.moveRequest(form({ id: RECORD_ID, status: "QUALIFIED" }))],
  ],
  { requireOwner, writes },
);
