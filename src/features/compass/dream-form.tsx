"use client";

import { ActionForm, SubmitButton, type FormMessages } from "@/components/coulisses/action-form";
import { SelectField } from "@/components/coulisses/select-field";
import { Field } from "@/components/ui/field";
import type { Horizon, Milestone } from "@/lib/compass/compass";
import { saveDream } from "./actions";

export type DreamFormCopy = {
  title: string;
  why: string;
  horizon: string;
  obstacle: string;
  firstStep: string;
  milestones: string;
  milestonesHint: string;
  optional: string;
  horizons: ReadonlyArray<{ value: Horizon; label: string }>;
};

type DreamFormProps = {
  copy: DreamFormCopy;
  submit: string;
  messages: FormMessages;
  /** Le rêve à modifier ; sans lui, le formulaire en ajoute un. */
  dream?: {
    id: string;
    title: string;
    why: string | null;
    horizon: string;
    obstacle: string | null;
    firstStep: string | null;
    milestones: readonly Milestone[];
  };
};

/** Un rêve, décomposé : pourquoi, horizon, obstacle, première pierre, jalons. */
export function DreamForm({ copy, submit, messages, dream }: DreamFormProps) {
  return (
    <ActionForm action={saveDream} messages={messages} className="flex flex-col gap-4">
      <input type="hidden" name="id" value={dream?.id ?? ""} />
      <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_12rem]">
        <Field
          label={copy.title}
          name="title"
          required
          maxLength={160}
          defaultValue={dream?.title}
        />
        <SelectField
          name="horizon"
          label={copy.horizon}
          defaultValue={dream?.horizon ?? "5Y"}
          options={copy.horizons}
        />
      </div>
      <Field
        label={copy.why}
        optional={copy.optional}
        name="why"
        multiline
        rows={3}
        maxLength={2000}
        defaultValue={dream?.why ?? ""}
      />
      <div className="grid gap-4 md:grid-cols-2">
        <Field
          label={copy.obstacle}
          optional={copy.optional}
          name="obstacle"
          multiline
          rows={2}
          maxLength={2000}
          defaultValue={dream?.obstacle ?? ""}
        />
        <Field
          label={copy.firstStep}
          optional={copy.optional}
          name="firstStep"
          multiline
          rows={2}
          maxLength={600}
          defaultValue={dream?.firstStep ?? ""}
        />
      </div>
      <Field
        label={copy.milestones}
        optional={copy.optional}
        hint={copy.milestonesHint}
        name="milestones"
        multiline
        rows={4}
        maxLength={6000}
        defaultValue={dream?.milestones.map((milestone) => milestone.text).join("\n") ?? ""}
      />
      <SubmitButton pendingLabel={messages.saving} className="self-start">
        {submit}
      </SubmitButton>
    </ActionForm>
  );
}
