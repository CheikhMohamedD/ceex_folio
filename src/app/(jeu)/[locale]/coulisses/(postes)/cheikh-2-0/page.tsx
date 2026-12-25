import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { SubmitButton } from "@/components/coulisses/action-form";
import { Chapters } from "@/components/coulisses/chapters";
import type { CoulissesIcon } from "@/components/coulisses/icon";
import { Icon } from "@/components/coulisses/icon";
import { Journal, type JournalGroup } from "@/components/coulisses/journal";
import { journalCopy, linkedEntry } from "@/components/coulisses/journal-copy";
import { resetRoadmapTasks } from "@/features/cheikh-2-0/actions";
import { FramingTool, type FramingToolCopy } from "@/features/cheikh-2-0/framing-tool";
import { bugGroups, loopGroups, roadmapGroups, sheetGroups } from "@/features/cheikh-2-0/groups";
import { getCheikh } from "@/features/cheikh-2-0/queries";
import { FRAMING_FIELDS } from "@/lib/cheikh/framing";
import { VERDICTS } from "@/lib/cheikh/gate";
import { roadmapProgress, ROADMAP_WEEKS } from "@/lib/cheikh/roadmap";

export const instant = false;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations({ locale: "fr", namespace: "coulisses.cheikh.meta" });
  return { title: t("title") };
}

const PARTS = [
  { key: "roadmap", param: null, icon: "route" },
  { key: "prompt", param: "cadrer", icon: "target" },
  { key: "history", param: "fiches", icon: "history" },
  { key: "loop", param: "boucle", icon: "repeat" },
  { key: "bugs", param: "bugs", icon: "bug" },
] as const satisfies ReadonlyArray<{ key: string; param: string | null; icon: CoulissesIcon }>;

type Field = (typeof FRAMING_FIELDS)[number];

/** Cheikh 2.0 : la feuille de route, l'atelier de cadrage, ses fiches, la boucle et les bugs. */
export default async function CheikhPage({
  searchParams,
}: PageProps<"/[locale]/coulisses/cheikh-2-0">) {
  const { partie, voir } = await searchParams;
  const { tasks, sheets } = await getCheikh();
  const [t, tForm] = await Promise.all([
    getTranslations("coulisses.cheikh"),
    getTranslations("coulisses.form"),
  ]);
  const part = PARTS.find((entry) => entry.param === partie) ?? PARTS[0];
  const progress = roadmapProgress(tasks);
  const counts: Partial<Record<(typeof PARTS)[number]["key"], string>> = {
    roadmap: `${progress.done}/${progress.total}`,
    history: String(sheets.length),
    loop: "8",
    bugs: "7",
  };

  const chapters = (
    <Chapters
      label={t("toc.label")}
      current={part.key}
      items={PARTS.map((entry) => ({
        key: entry.key,
        icon: entry.icon,
        href: `/coulisses/cheikh-2-0${entry.param ? `?partie=${entry.param}` : ""}`,
        label: t(`toc.${entry.key}`),
        count: counts[entry.key],
        waiting: entry.key === "roadmap" && progress.done < progress.total,
      }))}
    />
  );

  const byField = (part: "label" | "hint" | "placeholder" | "short") =>
    Object.fromEntries(
      FRAMING_FIELDS.map((field) => [field, t(`prompt.fields.${field}.${part}`)]),
    ) as Record<Field, string>;
  const promptText = {
    labels: Object.fromEntries(
      FRAMING_FIELDS.map((field) => [field, t(`prompt.labels.${field}`)]),
    ) as Record<Field, string>,
    missing: t("prompt.missing"),
    closing: [t("prompt.closing.1"), t("prompt.closing.2"), t("prompt.closing.3")],
  };
  const questions = [
    t("gate.questions.1"),
    t("gate.questions.2"),
    t("gate.questions.3"),
    t("gate.questions.4"),
  ];
  const pdf: FramingToolCopy["pdf"] = {
    fields: byField("short"),
    questions,
    verdicts: Object.fromEntries(
      VERDICTS.map((verdict) => [
        verdict,
        { title: t(`gate.verdicts.${verdict}.title`), text: t(`gate.verdicts.${verdict}.text`) },
      ]),
    ) as FramingToolCopy["pdf"]["verdicts"],
    weeks: Array.from({ length: ROADMAP_WEEKS }, (_, index) =>
      t(`roadmap.weeks.${String(index + 1) as "1"}.label`),
    ),
  };
  const pdfTasks = tasks.map(({ label, done }) => ({ label, done }));

  if (part.key === "prompt") {
    const [labels, hints, placeholders] = [
      byField("label"),
      byField("hint"),
      byField("placeholder"),
    ];
    return (
      <FramingTool
        chapters={chapters}
        tasks={pdfTasks}
        copy={{
          title: t("title"),
          steps: t("toc.prompt"),
          prompt: {
            tab: t("prompt.tab"),
            title: t("prompt.title"),
            lead: t("prompt.lead"),
            fields: Object.fromEntries(
              FRAMING_FIELDS.map((field) => [
                field,
                { label: labels[field], hint: hints[field], placeholder: placeholders[field] },
              ]),
            ) as FramingToolCopy["prompt"]["fields"],
            output: t("prompt.output"),
            score: t.raw("prompt.score") as string,
            clear: t("prompt.clear"),
            copy: t("prompt.copy"),
            copied: t("prompt.copied"),
            copyFallback: t("prompt.copyFallback"),
            export: t("prompt.export"),
            exporting: t("prompt.exporting"),
            exportingShort: tForm("saving"),
            exported: t.raw("prompt.exported") as string,
            exportFailed: t("prompt.exportFailed"),
            saveFailed: t("prompt.saveFailed"),
            incomplete: t("prompt.incomplete"),
          },
          promptText,
          gate: {
            tab: t("gate.tab"),
            title: t("gate.title"),
            lead: t("gate.lead"),
            nameLabel: t("gate.name.label"),
            namePlaceholder: t("gate.name.placeholder"),
            questions,
            yes: t("gate.yes"),
            no: t("gate.no"),
            reset: t("gate.reset"),
            verdict: t("gate.verdict"),
          },
          pdf,
        }}
      />
    );
  }

  const groups: JournalGroup[] =
    part.key === "roadmap"
      ? await roadmapGroups(tasks)
      : part.key === "history"
        ? await sheetGroups({ sheets, tasks: pdfTasks, promptCopy: promptText, pdfCopy: pdf })
        : part.key === "loop"
          ? await loopGroups()
          : await bugGroups();

  return (
    <Journal
      title={t("title")}
      copy={await journalCopy(t("search"))}
      initial={linkedEntry(voir)}
      chapters={chapters}
      tools={
        part.key === "roadmap" && progress.done > 0 ? (
          <form action={resetRoadmapTasks}>
            <SubmitButton pendingLabel={tForm("saving")} sound="retour">
              <Icon name="refresh" />
              {t("roadmap.reset")}
            </SubmitButton>
          </form>
        ) : undefined
      }
      empty={<p>{t("history.empty")}</p>}
      groups={groups}
    />
  );
}
