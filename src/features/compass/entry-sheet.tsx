import { getTranslations } from "next-intl/server";
import type { ReactNode } from "react";
import { SubmitButton } from "@/components/coulisses/action-form";
import { AddPanel, EditPanel } from "@/components/coulisses/add-panel";
import { deleteCopy } from "@/components/coulisses/delete-copy";
import { DeletePanel } from "@/components/coulisses/delete-panel";
import { formMessages } from "@/components/coulisses/form-messages";
import { Icon, type CoulissesIcon } from "@/components/coulisses/icon";
import type { JournalEntry, JournalGroup } from "@/components/coulisses/journal";
import { Parchment, Passage, type Tag } from "@/components/coulisses/parchment";
import {
  groupEntries,
  planProgress,
  SECTION_FIELDS,
  type EntryItem,
  type Section,
} from "@/lib/compass/entries";
import { moveCompassEntry, removeCompassEntry, toggleCompassEntry } from "./entry-actions";
import { EntryForm, type EntryFormCopy } from "./entry-form";

const LOOK: Record<Section, { icon: CoulissesIcon; image: string }> = {
  AGENDA: { icon: "clock", image: "maison" },
  AGENDA_QUOTE: { icon: "quote", image: "maison" },
  RITUAL: { icon: "repeat", image: "maison" },
  STRENGTH: { icon: "flame", image: "core" },
  STRENGTH_TIP: { icon: "bolt", image: "core" },
  WEAKNESS: { icon: "alert-triangle", image: "esprit" },
  PLAN_30: { icon: "target", image: "entre" },
  PLAN_6M: { icon: "flag-3", image: "entre" },
  PLAN_3Y: { icon: "mountain", image: "entre" },
  PLAN_3Y_QUOTE: { icon: "quote", image: "entre" },
  PRINCIPLE: { icon: "scale", image: "entre" },
  POST_RULE: { icon: "bulb", image: "id" },
};

export type EntryKit = {
  groups: (section: Section, entries: readonly EntryItem[]) => JournalGroup[];
  /** `repeated` : dans une liste vide, sans raccourci. */
  add: (section: Section, entries: readonly EntryItem[], repeated?: boolean) => ReactNode;
};

/**
 * Une entrée de carnet, quelle que soit sa section : la même ligne, la même fiche, le même
 * formulaire. SECTION_FIELDS dit quels champs elle porte.
 */
export async function entryKit(): Promise<EntryKit> {
  const [t, tForm, messages, remove] = await Promise.all([
    getTranslations("coulisses.compass.entries"),
    getTranslations("coulisses.form"),
    formMessages(),
    deleteCopy(),
  ]);

  const formCopy = (section: Section): EntryFormCopy => {
    const key = section as "AGENDA";
    const fields = SECTION_FIELDS[section];
    return {
      group: fields.group ? t(`sections.${key}.group`) : undefined,
      label: fields.label ? t(`sections.${key}.label`) : undefined,
      itemTitle: t(`sections.${key}.itemTitle`),
      body: fields.body ? t(`sections.${key}.body`) : undefined,
      extra: fields.extra ? t("sections.WEAKNESS.extra") : undefined,
      tone: t("tone"),
      tones: { NONE: t("tones.NONE"), ACCENT: t("tones.ACCENT"), GOLD: t("tones.GOLD") },
      groupHint: t("groupHint"),
      optional: tForm("optional"),
    };
  };
  const names = (entries: readonly EntryItem[]) =>
    groupEntries(entries)
      .map((group) => group.group)
      .filter(Boolean);
  const sectionTitle = (section: Section) => t(`sections.${section as "AGENDA"}.title`);
  const tag = (entry: EntryItem): Tag[] =>
    SECTION_FIELDS[entry.section].done
      ? [{ text: t(entry.done ? "stateDone" : "stateOpen"), tone: entry.done ? "fait" : "dispo" }]
      : entry.label
        ? [{ text: entry.label, tone: entry.tone === "NONE" ? undefined : "dispo" }]
        : [];

  const move = (entry: EntryItem, direction: "up" | "down") => (
    <form action={moveCompassEntry}>
      <input type="hidden" name="id" value={entry.id} />
      <input type="hidden" name="direction" value={direction} />
      <SubmitButton
        label={t(direction, { title: entry.title })}
        pendingLabel="…"
        sound="cran"
        className="btn"
      >
        <Icon name={direction === "up" ? "arrow-up" : "arrow-down"} />
        {t(`${direction}Short`)}
      </SubmitButton>
    </form>
  );

  const sheet = (entry: EntryItem, groups: readonly string[]) => {
    const copy = formCopy(entry.section);
    const { image } = LOOK[entry.section];
    const checkable = SECTION_FIELDS[entry.section].done;
    return (
      <Parchment
        image={image}
        title={entry.title}
        tags={tag(entry)}
        aside={entry.group || sectionTitle(entry.section)}
        actions={
          <>
            {checkable ? (
              <div className="duo-p">
                <form action={toggleCompassEntry}>
                  <input type="hidden" name="id" value={entry.id} />
                  <input type="hidden" name="done" value={String(!entry.done)} />
                  <SubmitButton
                    className={entry.done ? "btn" : "btn or"}
                    shortcut="a"
                    hint={t(entry.done ? "uncheckShort" : "checkShort")}
                    pendingLabel={messages.saving}
                    sound={entry.done ? "retour" : "acquis"}
                  >
                    {t(entry.done ? "uncheckShort" : "checkShort")}
                  </SubmitButton>
                </form>
              </div>
            ) : null}
            <div className="duo-p">
              {move(entry, "up")}
              {move(entry, "down")}
            </div>
            <EditPanel
              label={t("edit")}
              eyebrow={sectionTitle(entry.section)}
              title={entry.title}
              image={image}
              closeLabel={tForm("closePanel")}
            >
              <EntryForm
                section={entry.section}
                fields={SECTION_FIELDS[entry.section]}
                copy={copy}
                submit={t("save")}
                messages={messages}
                groups={groups}
                entry={entry}
              />
            </EditPanel>
            <DeletePanel
              id={entry.id}
              name={entry.title}
              copy={remove}
              action={removeCompassEntry}
            />
          </>
        }
      >
        {entry.body ? <p className="brut">{entry.body}</p> : null}
        <Passage title={t("sections.WEAKNESS.extra")} text={entry.extra} />
      </Parchment>
    );
  };

  const line = (entry: EntryItem, groups: readonly string[]): JournalEntry => {
    const checkable = SECTION_FIELDS[entry.section].done;
    // Une force porte une icône en guise d'étiquette : elle se lit sur la fiche, pas en note.
    const label = entry.label && /[\p{L}\d]/u.test(entry.label) ? entry.label : null;
    return {
      id: entry.id,
      tone: checkable ? (entry.done ? "fait" : "dispo") : entry.tone === "GOLD" ? "fait" : "dispo",
      icon: entry.done ? "check" : LOOK[entry.section].icon,
      title: entry.title,
      notes: [label, entry.body && excerpt(entry.body)]
        .filter((text): text is string => Boolean(text))
        .map((text) => ({ text })),
      detail: sheet(entry, groups),
    };
  };

  return {
    groups(section, entries) {
      const list = groupEntries(entries);
      const groups = names(entries);
      return list.map((group, index) => {
        const { done, total } = planProgress(group.entries);
        return {
          key: `${section}-${index}`,
          title: group.group || sectionTitle(section),
          note: SECTION_FIELDS[section].done
            ? t("progress", { done: String(done), total: String(total) })
            : undefined,
          entries: group.entries.map((entry) => line(entry, groups)),
        };
      });
    },
    add(section, entries, repeated) {
      return (
        <AddPanel
          repeated={repeated}
          label={t("addShort")}
          eyebrow={sectionTitle(section)}
          title={t(`sections.${section as "AGENDA"}.add`)}
          image={LOOK[section].image}
          closeLabel={tForm("closePanel")}
        >
          <EntryForm
            section={section}
            fields={SECTION_FIELDS[section]}
            copy={formCopy(section)}
            submit={t("submit")}
            messages={messages}
            groups={names(entries)}
          />
        </AddPanel>
      );
    },
  };
}

const excerpt = (text: string) => (text.length > 90 ? `${text.slice(0, 88).trimEnd()}…` : text);
