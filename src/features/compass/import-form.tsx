"use client";

import { CircleAlert, Check } from "lucide-react";
import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { buttonClasses } from "@/components/ui/button-classes";
import { importCompassExport, type ImportResult } from "./import-actions";

export type ImportFormCopy = {
  file: string;
  submit: string;
  pending: string;
  errors: Record<"file" | "format", string>;
  /** Le message de réussite, avec {projects}, {tasks}, {posts}, {dreams} et {checks}. */
  done: string;
};

function Submit({ copy }: { copy: ImportFormCopy }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      aria-disabled={pending}
      className={buttonClasses(undefined, "self-start")}
    >
      {pending ? copy.pending : copy.submit}
    </button>
  );
}

function doneMessage(template: string, counts: Record<string, number>): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) =>
    key in counts ? String(counts[key]) : match,
  );
}

/** Le fichier JSON exporté par l'artefact, envoyé tel quel : l'import est rejouable. */
export function ImportForm({ copy }: { copy: ImportFormCopy }) {
  const [state, action] = useActionState<ImportResult | null, FormData>(importCompassExport, null);
  return (
    <form action={action} className="flex flex-col gap-3">
      <div className="flex flex-col gap-1.5">
        <label htmlFor="import-boussole" className="font-display text-[0.9375rem] font-semibold">
          {copy.file}
        </label>
        <input
          id="import-boussole"
          type="file"
          name="file"
          accept="application/json,.json"
          required
          className="min-h-12 w-full max-w-md rounded-sheet border-[1.5px] border-ink bg-sheet px-3 py-2.5 text-base file:mr-3 file:cursor-pointer file:border-0 file:bg-transparent file:font-display file:font-semibold"
        />
      </div>
      <Submit copy={copy} />
      <p aria-live="polite" className="text-sm empty:hidden">
        {state && !state.ok ? (
          <span className="flex items-center gap-1.5 font-medium text-error">
            <CircleAlert size={16} strokeWidth={1.5} absoluteStrokeWidth aria-hidden />
            {copy.errors[state.error]}
          </span>
        ) : state?.ok ? (
          <span className="flex items-center gap-1.5 text-success">
            <Check size={16} strokeWidth={1.5} absoluteStrokeWidth aria-hidden />
            {doneMessage(copy.done, state.counts)}
          </span>
        ) : null}
      </p>
    </form>
  );
}
