import { SelectField } from "@/components/coulisses/select-field";
import { Field } from "@/components/ui/field";
import type { Pillar } from "@/lib/compass/posts";

type QuickIdeaFieldsProps = {
  label: string;
  pillarLabel: string;
  pillars: ReadonlyArray<{ value: Pillar; label: string }>;
};

/** Noter une idée de post en une phrase : un post au statut « Idée », sans date ni texte. */
export function QuickIdeaFields({ label, pillarLabel, pillars }: QuickIdeaFieldsProps) {
  return (
    <>
      <input type="hidden" name="id" value="" />
      <input type="hidden" name="lang" value="FR" />
      <input type="hidden" name="status" value="IDEA" />
      <input type="hidden" name="date" value="" />
      <input type="hidden" name="body" value="" />
      <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_14rem]">
        <Field label={label} name="title" required maxLength={200} />
        <SelectField name="pillar" label={pillarLabel} defaultValue="BUILD" options={pillars} />
      </div>
    </>
  );
}
