"use client";

import { useState, useTransition } from "react";
import { play } from "@/lib/game/sound";
import { rethrowNavigation } from "@/lib/coulisses/navigation-error";
import type { ActionResult } from "@/lib/coulisses/action-result";
import type { DeleteCopy } from "./delete-panel";
import { useClosePanel } from "./panel";
import { announce } from "./toast";

type ConfirmFormProps = {
  id: string;
  copy: DeleteCopy;
  text: string;
  action: (formData: FormData) => Promise<ActionResult | void>;
};

export function ConfirmForm({ id, copy, text, action }: ConfirmFormProps) {
  const close = useClosePanel();
  const [failed, setFailed] = useState(false);
  const [pending, start] = useTransition();
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        start(async () => {
          try {
            await action(data);
          } catch (error) {
            rethrowNavigation(error);
            play("erreur");
            setFailed(true);
            return;
          }
          announce(copy.done);
          close?.();
        });
      }}
    >
      <input type="hidden" name="id" value={id} />
      <div className="hud-corps">
        <p>{text}</p>
      </div>
      <p className="erreur" role="alert">
        {failed ? copy.failed : ""}
      </p>
      <footer className="f-actes">
        <button type="submit" className="fant danger plein" disabled={pending} data-sound="retour">
          {pending ? copy.pending : copy.confirm}
        </button>
        <button
          type="button"
          className="fant"
          data-autofocus
          data-sound="off"
          onClick={close ?? undefined}
        >
          {copy.cancel}
        </button>
      </footer>
    </form>
  );
}
