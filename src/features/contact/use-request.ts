"use client";

import { unstable_rethrow } from "next/navigation";
import { useActionState } from "react";
import type { ContactState } from "./actions";
import { formValues } from "./fields";

type Send<Field extends string> = (
  previous: ContactState<Field>,
  formData: FormData,
) => Promise<ContactState<Field>>;

/**
 * Envoie une demande sans jamais perdre ce qui a été écrit : si le réseau lâche, la Server
 * Action lève une erreur que React porterait jusqu'à la page entière. Ici, elle devient un
 * message sous le formulaire, avec les réponses toujours en place.
 */
export function useRequest<Field extends string>(send: Send<Field>, fields: readonly Field[]) {
  return useActionState<ContactState<Field>, FormData>(
    async (previous, formData) => {
      try {
        return await send(previous, formData);
      } catch (error) {
        // Une redirection de Next.js est aussi une « erreur » : elle suit son chemin.
        unstable_rethrow(error);
        return {
          status: "error",
          fieldErrors: {},
          formError: "network",
          values: formValues(formData, fields),
        };
      }
    },
    { status: "idle" },
  );
}
