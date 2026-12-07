"use client";

import { ActionForm, SubmitButton, type FormMessages } from "@/components/coulisses/action-form";
import { SelectField } from "@/components/coulisses/select-field";
import { Field } from "@/components/ui/field";
import {
  SCORE_MAX,
  SCORE_MIN,
  VALUE_CHAIN,
  type Category,
  type ProjectStatus,
  type ValueChainActivity,
  type ValueChainStep,
} from "@/lib/compass/compass";
import { saveProject } from "./actions";

const DIMENSIONS = ["dimOrga", "dimInfo", "dimPartners", "dimFlux"] as const;
type Dimension = (typeof DIMENSIONS)[number];

export type ProjectFormCopy = {
  basics: string;
  title: string;
  description: string;
  target: string;
  category: string;
  metric: string;
  status: string;
  notes: string;
  dream: string;
  noDream: string;
  dimensions: string;
  dimensionLabels: Record<Dimension, { label: string; hint: string }>;
  system: string;
  svsDemand: string;
  svsDemandHint: string;
  valueChain: string;
  valueChainHint: string;
  /** « {activity} : comment, concrètement ? », par activité. */
  valueChainNotes: Record<ValueChainActivity, string>;
  svsValue: string;
  scoring: string;
  feasibility: string;
  impact: string;
  revenue: string;
  optional: string;
  activities: Record<ValueChainActivity, string>;
  categories: ReadonlyArray<{ value: Category; label: string }>;
  statuses: ReadonlyArray<{ value: ProjectStatus; label: string }>;
};

export type ProjectFormValues = {
  id: string;
  title: string;
  description: string | null;
  target: string | null;
  category: string;
  metric: string | null;
  status: ProjectStatus;
  notes: string | null;
  dimOrga: string | null;
  dimInfo: string | null;
  dimPartners: string | null;
  dimFlux: string | null;
  svsDemand: string | null;
  svsValue: string | null;
  valueChain: readonly ValueChainStep[];
  feasibilityScore: number;
  impactScore: number;
  revenueScore: number;
  dreamId: string | null;
};

type ProjectFormProps = {
  copy: ProjectFormCopy;
  submit: string;
  dreams: ReadonlyArray<{ id: string; title: string }>;
  messages: FormMessages;
  /** Le projet à modifier ; sans lui, le formulaire en ajoute un. */
  project?: ProjectFormValues;
};

const SCORES = Array.from({ length: SCORE_MAX - SCORE_MIN + 1 }, (_, index) => ({
  value: SCORE_MIN + index,
  label: String(SCORE_MIN + index),
}));

const LEGEND = "mb-3 font-display text-card font-semibold";
const FIELDSET = "flex flex-col gap-4";
const RULED = "w-full border-t border-rule pt-4";

/** Ajout ou modification d'un projet de la boîte, cadré avec ITIL 4. */
export function ProjectForm({ copy, submit, dreams, messages, project }: ProjectFormProps) {
  const chosen = (key: ValueChainActivity) => project?.valueChain.find((step) => step.key === key);
  return (
    <ActionForm action={saveProject} messages={messages} className="flex flex-col gap-6">
      <input type="hidden" name="id" value={project?.id ?? ""} />
      <input
        type="hidden"
        name="valueChainOrder"
        value={project?.valueChain.map((step) => step.key).join(",") ?? ""}
      />

      <fieldset className="flex flex-col gap-4">
        <legend className={LEGEND}>{copy.basics}</legend>
        <Field
          label={copy.title}
          name="title"
          required
          maxLength={160}
          defaultValue={project?.title}
        />
        <Field
          label={copy.description}
          optional={copy.optional}
          name="description"
          multiline
          rows={2}
          maxLength={2000}
          defaultValue={project?.description ?? ""}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            label={copy.target}
            optional={copy.optional}
            name="target"
            maxLength={600}
            defaultValue={project?.target ?? ""}
          />
          <Field
            label={copy.metric}
            optional={copy.optional}
            name="metric"
            maxLength={400}
            defaultValue={project?.metric ?? ""}
          />
          <SelectField
            name="category"
            label={copy.category}
            defaultValue={project?.category ?? "other"}
            options={copy.categories}
          />
          <SelectField
            name="status"
            label={copy.status}
            defaultValue={project?.status ?? "IDEA"}
            options={copy.statuses}
          />
          <SelectField
            name="dreamId"
            label={copy.dream}
            defaultValue={project?.dreamId ?? ""}
            options={[
              { value: "", label: copy.noDream },
              ...dreams.map((dream) => ({ value: dream.id, label: dream.title })),
            ]}
          />
        </div>
        <Field
          label={copy.notes}
          optional={copy.optional}
          name="notes"
          multiline
          rows={3}
          maxLength={6000}
          defaultValue={project?.notes ?? ""}
        />
      </fieldset>

      <fieldset className={FIELDSET}>
        <legend className={`${LEGEND} ${RULED}`}>{copy.dimensions}</legend>
        <div className="grid gap-4 md:grid-cols-2">
          {DIMENSIONS.map((dimension) => (
            <Field
              key={dimension}
              label={copy.dimensionLabels[dimension].label}
              hint={copy.dimensionLabels[dimension].hint}
              optional={copy.optional}
              name={dimension}
              multiline
              rows={3}
              maxLength={2000}
              defaultValue={project?.[dimension] ?? ""}
            />
          ))}
        </div>
      </fieldset>

      <fieldset className={FIELDSET}>
        <legend className={`${LEGEND} ${RULED}`}>{copy.system}</legend>
        <Field
          label={copy.svsDemand}
          hint={copy.svsDemandHint}
          optional={copy.optional}
          name="svsDemand"
          multiline
          rows={2}
          maxLength={2000}
          defaultValue={project?.svsDemand ?? ""}
        />
        <fieldset className="flex flex-col gap-2">
          <legend className="font-display text-[0.9375rem] font-semibold">{copy.valueChain}</legend>
          <p className="text-sm text-ink-soft">{copy.valueChainHint}</p>
          <ul className="flex flex-col gap-2">
            {VALUE_CHAIN.map((activity) => (
              <li
                key={activity}
                className="flex flex-col gap-2 rounded-sheet border border-rule bg-paper px-3 py-2 has-checked:border-ink has-checked:bg-kraft"
              >
                <label className="flex min-h-11 cursor-pointer items-center gap-3">
                  <input
                    type="checkbox"
                    name="valueChain"
                    value={activity}
                    defaultChecked={chosen(activity) !== undefined}
                    className="peer size-5 shrink-0 accent-(--stamp-strong)"
                  />
                  <span>{copy.activities[activity]}</span>
                </label>
                <Field
                  label={copy.valueChainNotes[activity]}
                  hideLabel
                  placeholder={copy.valueChainNotes[activity]}
                  name={`note-${activity}`}
                  maxLength={400}
                  defaultValue={chosen(activity)?.note ?? ""}
                />
              </li>
            ))}
          </ul>
        </fieldset>
        <Field
          label={copy.svsValue}
          optional={copy.optional}
          name="svsValue"
          multiline
          rows={2}
          maxLength={2000}
          defaultValue={project?.svsValue ?? ""}
        />
      </fieldset>

      <fieldset className={FIELDSET}>
        <legend className={`${LEGEND} ${RULED}`}>{copy.scoring}</legend>
        <div className="grid gap-4 sm:grid-cols-3">
          <SelectField
            name="feasibilityScore"
            label={copy.feasibility}
            defaultValue={project?.feasibilityScore ?? 5}
            options={SCORES}
          />
          <SelectField
            name="impactScore"
            label={copy.impact}
            defaultValue={project?.impactScore ?? 5}
            options={SCORES}
          />
          <SelectField
            name="revenueScore"
            label={copy.revenue}
            defaultValue={project?.revenueScore ?? 5}
            options={SCORES}
          />
        </div>
      </fieldset>

      <SubmitButton pendingLabel={messages.saving} className="self-start">
        {submit}
      </SubmitButton>
    </ActionForm>
  );
}
