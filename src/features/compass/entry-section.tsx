import { ArrowDown, ArrowUp, Check, Plus } from "lucide-react";
import { getTranslations } from "next-intl/server";
import type { ReactNode } from "react";
import type { FormMessages } from "@/components/coulisses/action-form";
import { DeleteForm, LINK_BUTTON } from "@/components/coulisses/delete-form";
import { CoulissesSection } from "@/components/coulisses/section";
import { Progress } from "@/components/ui/progress";
import {
  groupEntries,
  planProgress,
  SECTION_FIELDS,
  type EntryItem,
  type Section,
} from "@/lib/compass/entries";
import { cn } from "@/lib/cn";
import { moveCompassEntry, removeCompassEntry, toggleCompassEntry } from "./entry-actions";
import { EntryForm, type EntryFormCopy } from "./entry-form";

type EntrySectionProps = {
  section: Section;
  entries: readonly EntryItem[];
  messages: FormMessages;
  /** Ancre de la section dans la page. */
  id: string;
};

const SHEET = "rounded-sheet border-[1.5px] border-ink bg-sheet";

/** Une entrée telle qu'elle se lit, selon sa section. */
function EntryBody({ entry, weakness }: { entry: EntryItem; weakness: string }) {
  switch (entry.section) {
    case "AGENDA":
      return (
        <div className="grid grid-cols-[4rem_minmax(0,1fr)] gap-3">
          <span className="pt-1 text-right meta text-stamp-strong">{entry.label}</span>
          <div
            className={cn(
              "min-w-0 rounded-r-sheet border-l-[3px] px-4 py-2",
              entry.tone === "ACCENT" && "border-stamp-strong bg-paper",
              entry.tone === "GOLD" && "border-ink bg-kraft",
              entry.tone === "NONE" && "border-rule",
            )}
          >
            <p className="font-semibold wrap-break-word">{entry.title}</p>
            {entry.body ? (
              // Le gris doux manque de contraste sur le kraft : l'encre pleine, là.
              <p
                className={cn(
                  "text-sm wrap-break-word",
                  entry.tone === "GOLD" ? "text-ink" : "text-ink-soft",
                )}
              >
                {entry.body}
              </p>
            ) : null}
          </div>
        </div>
      );
    case "AGENDA_QUOTE":
    case "PLAN_3Y_QUOTE":
      return (
        <blockquote className="border-l-[3px] border-stamp-strong py-1 pl-4 font-display text-[1.0625rem] wrap-break-word italic">
          « {entry.title} »
        </blockquote>
      );
    case "RITUAL":
    case "STRENGTH_TIP":
    case "POST_RULE":
      return (
        <p className="wrap-break-word">
          <strong className="font-semibold">{entry.label ?? entry.title}</strong>
          {" : "}
          <span className="text-ink-soft">{entry.label ? entry.title : entry.body}</span>
        </p>
      );
    case "STRENGTH":
    case "PRINCIPLE":
      return (
        <div className="flex flex-col items-center gap-1 text-center">
          {entry.label ? (
            <span aria-hidden className="text-[1.75rem] leading-none">
              {entry.label}
            </span>
          ) : null}
          <p className="meta text-stamp-strong">{entry.title}</p>
          {entry.body ? (
            <p className="text-sm wrap-break-word text-ink-soft">{entry.body}</p>
          ) : null}
        </div>
      );
    case "WEAKNESS":
      return (
        <div className="flex flex-col gap-1">
          <p className="meta text-error">{weakness}</p>
          <p className="font-semibold wrap-break-word">{entry.title}</p>
          {entry.body ? (
            <p className="text-sm wrap-break-word text-ink-soft">{entry.body}</p>
          ) : null}
          {entry.extra ? (
            <p className="text-sm font-medium wrap-break-word text-stamp-strong">→ {entry.extra}</p>
          ) : null}
        </div>
      );
    case "PLAN_6M":
      return (
        <div className="relative pl-6">
          <span
            aria-hidden
            className={cn(
              "absolute top-1.5 left-0 size-3 rounded-full border-2",
              entry.tone === "GOLD" ? "border-stamp-strong" : "border-ink",
              entry.tone === "ACCENT" && "bg-ink",
            )}
          />
          {entry.label ? <p className="meta text-stamp-strong">{entry.label}</p> : null}
          <p className="font-display font-semibold wrap-break-word">{entry.title}</p>
          {entry.body ? (
            <p className="text-sm wrap-break-word text-ink-soft">{entry.body}</p>
          ) : null}
        </div>
      );
    case "PLAN_30":
      return (
        <div className={cn("min-w-0", entry.done && "text-ink-soft line-through")}>
          <p className="font-semibold wrap-break-word">{entry.title}</p>
          {entry.body ? (
            <p className="text-sm wrap-break-word text-ink-soft">{entry.body}</p>
          ) : null}
        </div>
      );
    case "PLAN_3Y":
      return <p className="wrap-break-word">{entry.title}</p>;
  }
}

/** La case d'une action du plan à 30 jours : un formulaire, qui marche sans JavaScript. */
function CheckForm({ entry, label }: { entry: EntryItem; label: string }) {
  return (
    <form action={toggleCompassEntry}>
      <input type="hidden" name="id" value={entry.id} />
      <input type="hidden" name="done" value={String(!entry.done)} />
      <button
        type="submit"
        aria-pressed={entry.done}
        aria-label={label}
        className="grid size-11 shrink-0 cursor-pointer place-items-center"
      >
        <span
          className={cn(
            "grid size-6 place-items-center rounded-[3px] border-[1.5px] border-ink",
            entry.done && "bg-ink text-on-fill",
          )}
        >
          {entry.done ? <Check size={16} strokeWidth={2} aria-hidden /> : null}
        </span>
      </button>
    </form>
  );
}

function MoveForm({
  id,
  direction,
  label,
}: {
  id: string;
  direction: "up" | "down";
  label: string;
}) {
  const Icon = direction === "up" ? ArrowUp : ArrowDown;
  return (
    <form action={moveCompassEntry}>
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="direction" value={direction} />
      <button
        type="submit"
        aria-label={label}
        className={`${LINK_BUTTON} px-2 text-ink-soft hover:text-ink`}
      >
        <Icon size={18} strokeWidth={1.5} absoluteStrokeWidth aria-hidden />
      </button>
    </form>
  );
}

/**
 * Une section du contenu de la Boussole : ses entrées rangées par bloc, chacune avec
 * « Modifier » (le formulaire, monter, descendre, supprimer), et l'ajout en bas.
 */
export async function EntrySection({ section, entries, messages, id }: EntrySectionProps) {
  const [t, tForm] = await Promise.all([
    getTranslations("coulisses.compass.entries"),
    getTranslations("coulisses.form"),
  ]);
  const key = section as "AGENDA";
  const fields = SECTION_FIELDS[section];
  const copy: EntryFormCopy = {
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
  const groups = groupEntries(entries);
  // Le numéro d'une entrée dans la section, tous blocs confondus (« Faille 3 »).
  const rank = new Map(
    groups.flatMap((group) => group.entries).map((entry, index) => [entry.id, index + 1]),
  );
  const groupNames = groups.map((group) => group.group).filter(Boolean);
  const grid = section === "STRENGTH" || section === "PRINCIPLE";
  const progress = section === "PLAN_30" ? planProgress(entries) : null;

  const editor = (entry: EntryItem): ReactNode => (
    <details className="min-w-0">
      <summary className={`${LINK_BUTTON} text-ink-soft hover:text-ink`}>{t("edit")}</summary>
      <div className="flex flex-col gap-3 pt-3">
        <EntryForm
          section={section}
          fields={fields}
          copy={copy}
          submit={t("save")}
          messages={messages}
          groups={groupNames}
          entry={entry}
        />
        <div className="flex flex-wrap items-start gap-x-4 gap-y-1 border-t border-dotted border-ink-soft pt-2">
          <MoveForm id={entry.id} direction="up" label={t("up", { title: entry.title })} />
          <MoveForm id={entry.id} direction="down" label={t("down", { title: entry.title })} />
          <DeleteForm
            id={entry.id}
            label={t("delete")}
            confirm={tForm("deleteConfirm")}
            action={removeCompassEntry}
          />
        </div>
      </div>
    </details>
  );

  return (
    <CoulissesSection id={id} title={t(`sections.${key}.title`)}>
      {progress ? (
        <Progress
          current={progress.done}
          total={Math.max(progress.total, 1)}
          label={t("planProgress", { done: String(progress.done), total: String(progress.total) })}
        />
      ) : null}
      {entries.length === 0 ? <p className="text-ink-soft">{t("empty")}</p> : null}
      {groups.map((group) => (
        <div key={group.group || "_"} className="flex flex-col gap-3">
          {group.group ? <h3 className="meta text-stamp-strong">{group.group}</h3> : null}
          <ul className={cn("grid gap-3", grid && "sm:grid-cols-2 lg:grid-cols-4")}>
            {group.entries.map((entry) => {
              return (
                <li
                  key={entry.id}
                  className={cn(
                    "flex min-w-0 gap-2",
                    grid ? `${SHEET} flex-col p-4` : "items-start",
                  )}
                >
                  {section === "PLAN_30" ? (
                    <CheckForm
                      entry={entry}
                      label={t(entry.done ? "uncheck" : "check", { title: entry.title })}
                    />
                  ) : null}
                  <div className="flex min-w-0 flex-1 flex-col gap-1">
                    <EntryBody
                      entry={entry}
                      weakness={t("weakness", { index: String(rank.get(entry.id) ?? 0) })}
                    />
                    {editor(entry)}
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
      <details className={SHEET}>
        <summary className={`${LINK_BUTTON} px-4 sm:px-6`}>
          <Plus size={20} strokeWidth={1.5} absoluteStrokeWidth aria-hidden />
          {t(`sections.${key}.add`)}
        </summary>
        <div className="border-t border-rule p-4 sm:p-6">
          <EntryForm
            section={section}
            fields={fields}
            copy={copy}
            submit={t("submit")}
            messages={messages}
            groups={groupNames}
          />
        </div>
      </details>
    </CoulissesSection>
  );
}
