"use client";

import { startTransition, useActionState, useEffect, useState } from "react";
import { Icon } from "@/components/coulisses/icon";
import { useClosePanel } from "@/components/coulisses/panel";
import { play } from "@/lib/game/sound";
import { importCompassExport, type ImportResult } from "./import-actions";

export type ImportFormCopy = {
  file: string;
  choose: string;
  submit: string;
  pending: string;
  cancel: string;
  errors: Record<"file" | "format", string>;
  /** Le message de réussite, avec {projects}, {tasks}, {posts}, {dreams} et {checks}. */
  done: string;
};

const doneMessage = (template: string, counts: Record<string, number>) =>
  template.replace(/\{(\w+)\}/g, (match, key: string) =>
    key in counts ? String(counts[key]) : match,
  );

/** Le fichier JSON exporté par l'ancien artefact, envoyé tel quel : l'import est rejouable. */
export function ImportForm({ copy, lead }: { copy: ImportFormCopy; lead: string }) {
  const close = useClosePanel();
  const [name, setName] = useState("");
  const [state, send, pending] = useActionState<ImportResult | null, FormData>(
    importCompassExport,
    null,
  );
  useEffect(() => {
    if (state) play(state.ok ? "acquis" : "erreur");
  }, [state]);
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        startTransition(() => send(data));
      }}
    >
      <div className="hud-corps">
        <p>{lead}</p>
        <label className="btn car-f">
          <Icon name="upload" />
          {name || copy.choose}
          <input
            type="file"
            name="file"
            accept="application/json,.json"
            aria-label={copy.file}
            required
            onChange={(event) => setName(event.target.files?.[0]?.name ?? "")}
          />
        </label>
        <p role="status">{state?.ok ? doneMessage(copy.done, state.counts) : ""}</p>
      </div>
      <p className="erreur" role="alert">
        {state && !state.ok ? copy.errors[state.error] : ""}
      </p>
      <footer className="f-actes">
        <button type="submit" className="acquerir" aria-disabled={pending} data-sound="off">
          <kbd aria-hidden="true">↵</kbd>
          {pending ? copy.pending : copy.submit}
        </button>
        <button type="button" className="fant" data-sound="off" onClick={close ?? undefined}>
          {copy.cancel}
        </button>
      </footer>
    </form>
  );
}
