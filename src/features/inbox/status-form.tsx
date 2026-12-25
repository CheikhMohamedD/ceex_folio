"use client";

import { ActionForm, type FormMessages } from "@/components/coulisses/action-form";
import { SelectField } from "@/components/coulisses/field";
import { changeRequestStatus } from "./actions";

type StatusFormProps = {
  id: string;
  status: string;
  options: ReadonlyArray<{ value: string; label: string }>;
  label: string;
  submit: string;
  messages: FormMessages;
};

/** Le statut d'une demande : n'importe lequel, quand l'étape suivante ne convient pas. */
export function StatusForm({ id, status, options, label, submit, messages }: StatusFormProps) {
  return (
    <ActionForm action={changeRequestStatus} messages={messages} submit={submit}>
      <input type="hidden" name="id" value={id} />
      <SelectField name="status" label={label} defaultValue={status} options={options} />
    </ActionForm>
  );
}
