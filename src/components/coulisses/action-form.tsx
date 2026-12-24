"use client";

import {
  startTransition,
  useActionState,
  useEffect,
  type FormEvent,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { useFormStatus } from "react-dom";
import type { ActionResult } from "@/lib/coulisses/action-result";
import { rethrowNavigation } from "@/lib/coulisses/navigation-error";
import { play } from "@/lib/game/sound";
import { useClosePanel } from "./panel";
import { announce } from "./toast";

export type FormMessages = {
  saving: string;
  saved: string;
  cancel: string;
  errors: Record<"invalid" | "notFound" | "network", string>;
};

type ActionFormProps = {
  action: (previous: ActionResult | null, formData: FormData) => Promise<ActionResult>;
  messages: FormMessages;
  submit: string;
  children: ReactNode;
  /** À droite de l'envoi, dans le pied du formulaire. */
  extra?: ReactNode;
  className?: string;
};

/**
 * Formulaire des Coulisses. La Server Action fait foi ; le pied dit où en est l'envoi. Réussi,
 * il ferme son panneau et l'annonce. Raté, rien n'est perdu : les champs restent remplis.
 * Ctrl + Entrée envoie, comme dans La Boussole.
 */
export function ActionForm({
  action,
  messages,
  submit,
  children,
  extra,
  className,
}: ActionFormProps) {
  const close = useClosePanel();
  const [state, send, pending] = useActionState(
    async (previous: ActionResult | "network" | null, formData: FormData) => {
      try {
        return await action(typeof previous === "string" ? null : previous, formData);
      } catch (error) {
        rethrowNavigation(error);
        return "network" as const;
      }
    },
    null,
  );
  const error = state === "network" ? "network" : state && !state.ok ? state.error : null;

  useEffect(() => {
    if (state === null) return;
    if (typeof state === "object" && state.ok) {
      play("valide");
      announce(messages.saved);
      close?.();
    } else play("erreur");
  }, [state, messages.saved, close]);

  // onSubmit et non action : avec action, React viderait les champs, même après un refus.
  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (pending) return;
    const data = new FormData(event.currentTarget);
    startTransition(() => send(data));
  };
  const onKeyDown = (event: KeyboardEvent<HTMLFormElement>) => {
    if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
      event.preventDefault();
      event.currentTarget.requestSubmit();
    }
  };

  return (
    // eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions -- Ctrl + Entrée envoie, depuis n’importe quel champ
    <form className={className} onSubmit={onSubmit} onKeyDown={onKeyDown}>
      <div className="hud-corps">{children}</div>
      <p className="erreur" role="alert">
        {error ? messages.errors[error] : ""}
      </p>
      <footer className="f-actes">
        <button type="submit" className="acquerir" data-sound="off" aria-disabled={pending}>
          <kbd aria-hidden="true">↵</kbd>
          {pending ? messages.saving : submit}
        </button>
        {close ? (
          <button type="button" className="fant" data-sound="off" onClick={close}>
            {messages.cancel}
          </button>
        ) : null}
        {extra ? <span className="droite">{extra}</span> : null}
      </footer>
    </form>
  );
}

type SubmitButtonProps = {
  children: ReactNode;
  pendingLabel: string;
  className?: string;
  /** Touche du clavier, et le mot qui l'accompagne dans la barre de commandes. */
  shortcut?: string;
  hint?: string;
  sound?: string;
  label?: string;
};

/** Le bouton d'un geste en un clic (cocher, monter, activer) : la Server Action est sur le formulaire. */
export function SubmitButton({
  children,
  pendingLabel,
  className = "btn",
  shortcut,
  hint,
  sound = "valide",
  label,
}: SubmitButtonProps) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className={className}
      aria-label={label}
      data-key={shortcut}
      data-hint={hint}
      data-sound={sound}
    >
      {shortcut ? <kbd aria-hidden="true">{shortcut.toUpperCase()}</kbd> : null}
      {pending ? pendingLabel : children}
    </button>
  );
}
