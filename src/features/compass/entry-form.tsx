"use client";

import { useId } from "react";
import { ActionForm, SubmitButton, type FormMessages } from "@/components/coulisses/action-form";
import { SelectField } from "@/components/coulisses/select-field";
import { Field } from "@/components/ui/field";
import type { EntryItem, Section, SectionFields, Tone } from "@/lib/compass/entries";
import { saveEntry } from "./entry-actions";

export type EntryFormCopy = {
  group?: string;
  label?: string;
  itemTitle: string;
  body?: string;
  extra?: string;
  tone: string;
  tones: Record<Tone, string>;
  groupHint: string;
  optional: string;
};

type EntryFormProps = {
  section: Section;
  fields: SectionFields;
  copy: EntryFormCopy;
  submit: string;
  messages: FormMessages;
  /** Les blocs existants de la section, proposés à la saisie. */
  groups: readonly string[];
  /** L'entrée à modifier ; sans elle, le formulaire en ajoute une. */
  entry?: EntryItem;
};

/** Ajout ou modification d'une entrée : seuls les champs de sa section s'affichent. */
export function EntryForm({
  section,
  fields,
  copy,
  submit,
  messages,
  groups,
  entry,
}: EntryFormProps) {
  const listId = useId();
  const long = section.endsWith("QUOTE") || section === "PLAN_3Y";
  return (
    <ActionForm action={saveEntry} messages={messages} className="flex flex-col gap-4">
      <input type="hidden" name="id" value={entry?.id ?? ""} />
      <input type="hidden" name="section" value={section} />
      {fields.group || fields.label ? (
        <div className="grid gap-4 sm:grid-cols-2">
          {fields.group ? (
            <>
              <Field
                label={copy.group ?? ""}
                name="group"
                required
                maxLength={120}
                list={listId}
                hint={copy.groupHint}
                defaultValue={entry?.group ?? groups.at(-1) ?? ""}
              />
              <datalist id={listId}>
                {groups.map((group) => (
                  <option key={group} value={group} />
                ))}
              </datalist>
            </>
          ) : null}
          {fields.label ? (
            <Field
              label={copy.label ?? ""}
              optional={copy.optional}
              name="label"
              maxLength={60}
              defaultValue={entry?.label ?? ""}
            />
          ) : null}
        </div>
      ) : null}
      <Field
        label={copy.itemTitle}
        name="title"
        required
        maxLength={400}
        multiline={long ? true : undefined}
        rows={long ? 3 : undefined}
        defaultValue={entry?.title}
      />
      {fields.body ? (
        <Field
          label={copy.body ?? ""}
          optional={copy.optional}
          name="body"
          multiline
          rows={3}
          maxLength={2000}
          defaultValue={entry?.body ?? ""}
        />
      ) : null}
      {fields.extra ? (
        <Field
          label={copy.extra ?? ""}
          optional={copy.optional}
          name="extra"
          multiline
          rows={2}
          maxLength={1000}
          defaultValue={entry?.extra ?? ""}
        />
      ) : null}
      {fields.tone ? (
        <SelectField
          name="tone"
          label={copy.tone}
          defaultValue={entry?.tone ?? "NONE"}
          options={(["NONE", "ACCENT", "GOLD"] as const).map((tone) => ({
            value: tone,
            label: copy.tones[tone],
          }))}
        />
      ) : null}
      <SubmitButton pendingLabel={messages.saving} className="self-start">
        {submit}
      </SubmitButton>
    </ActionForm>
  );
}
