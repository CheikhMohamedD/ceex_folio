import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { ActionResult } from "@/lib/coulisses/action-result";
import { ActionForm, type FormMessages } from "./action-form";
import { Field } from "./field";
import { Panel } from "./panel";

vi.mock("@/lib/game/sound", () => ({ play: vi.fn() }));

const MESSAGES: FormMessages = {
  saving: "Enregistrement…",
  saved: "Enregistré.",
  cancel: "Annuler",
  errors: { invalid: "Vérifie les champs", notFound: "Fiche disparue", network: "Pas de réponse" },
};

// jsdom n'a pas les méthodes de <dialog>.
HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) {
  this.open = true;
};
HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) {
  this.open = false;
  this.dispatchEvent(new Event("close"));
};

function open(action: () => Promise<ActionResult>) {
  render(
    <Panel trigger="Modifier" eyebrow="Tâches" title="Scier" closeLabel="Fermer">
      <ActionForm action={action} messages={MESSAGES} submit="Enregistrer">
        <Field label="Intitulé" name="title" defaultValue="Scier" />
      </ActionForm>
    </Panel>,
  );
  fireEvent.click(screen.getByRole("button", { name: "Modifier" }));
  fireEvent.change(screen.getByLabelText("Intitulé"), { target: { value: "Scier droit" } });
}
const send = () => act(async () => fireEvent.submit(document.querySelector("form")!));

afterEach(cleanup);

describe("ActionForm dans un panneau", () => {
  it("se ferme une fois enregistré", async () => {
    const action = vi.fn(async (): Promise<ActionResult> => ({ ok: true }));
    open(action);
    await send();
    expect(action).toHaveBeenCalledOnce();
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it.each([
    ["un refus", async () => ({ ok: false, error: "invalid" }) as const, "Vérifie les champs"],
    [
      "une coupure du réseau",
      async () => {
        throw new TypeError("Failed to fetch");
      },
      "Pas de réponse",
    ],
  ])("après %s, reste ouvert et garde ce qui est écrit", async (_label, action, message) => {
    open(action);
    await send();
    expect(screen.getByRole("alert").textContent).toBe(message);
    expect(screen.getByLabelText<HTMLInputElement>("Intitulé").value).toBe("Scier droit");
  });
});
