"use client";

import { useId } from "react";
import { ActionForm, SubmitButton, type FormMessages } from "@/components/coulisses/action-form";
import { SelectField } from "@/components/coulisses/select-field";
import { Field } from "@/components/ui/field";
import type { TaskHorizon, TaskStatus } from "@/lib/compass/tasks";
import { saveTask } from "./task-actions";

export type TaskFormCopy = {
  title: string;
  notes: string;
  notesHint: string;
  horizon: string;
  importance: string;
  due: string;
  status: string;
  project: string;
  projectHint: string;
  optional: string;
  horizons: ReadonlyArray<{ value: TaskHorizon | ""; label: string }>;
  importances: ReadonlyArray<{ value: number; label: string }>;
  statuses: ReadonlyArray<{ value: TaskStatus; label: string }>;
};

type TaskFormProps = {
  copy: TaskFormCopy;
  submit: string;
  messages: FormMessages;
  /** Les projets déjà utilisés, proposés à la saisie. */
  projects: readonly string[];
  task?: {
    id: string;
    title: string;
    notes: string | null;
    horizon: TaskHorizon | null;
    importance: number;
    due: string | null;
    status: TaskStatus;
    project: string | null;
  };
};

/** Ajout ou modification d'une tâche de la Boussole. */
export function TaskForm({ copy, submit, messages, projects, task }: TaskFormProps) {
  const listId = useId();
  return (
    <ActionForm action={saveTask} messages={messages} className="flex flex-col gap-4">
      <input type="hidden" name="id" value={task?.id ?? ""} />
      <Field label={copy.title} name="title" required maxLength={200} defaultValue={task?.title} />
      <div className="grid gap-4 sm:grid-cols-2">
        <SelectField
          name="horizon"
          label={copy.horizon}
          defaultValue={task ? (task.horizon ?? "") : "SHORT"}
          options={copy.horizons}
        />
        <SelectField
          name="importance"
          label={copy.importance}
          defaultValue={task?.importance ?? 2}
          options={copy.importances}
        />
        <Field
          label={copy.due}
          optional={copy.optional}
          name="due"
          type="date"
          defaultValue={task?.due ?? ""}
        />
        <SelectField
          name="status"
          label={copy.status}
          defaultValue={task?.status ?? "TODO"}
          options={copy.statuses}
        />
      </div>
      <Field
        label={copy.project}
        optional={copy.optional}
        hint={copy.projectHint}
        name="project"
        maxLength={80}
        list={listId}
        defaultValue={task?.project ?? ""}
      />
      <datalist id={listId}>
        {projects.map((project) => (
          <option key={project} value={project} />
        ))}
      </datalist>
      <Field
        label={copy.notes}
        optional={copy.optional}
        hint={copy.notesHint}
        name="notes"
        multiline
        rows={3}
        maxLength={2000}
        defaultValue={task?.notes ?? ""}
      />
      <SubmitButton pendingLabel={messages.saving} className="self-start">
        {submit}
      </SubmitButton>
    </ActionForm>
  );
}
