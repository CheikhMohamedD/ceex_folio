import { getTranslations } from "next-intl/server";
import { Tabs } from "@/components/coulisses/chapters";
import { Journal } from "@/components/coulisses/journal";
import { journalCopy, linkedEntry } from "@/components/coulisses/journal-copy";
import { CONTENT_PAGES, type ContentPage, type Section } from "@/lib/compass/entries";
import { entryKit } from "./entry-sheet";
import { NotebookChapters } from "./notebook-chapters";
import { getCompassContent } from "./queries";

type ContentTab = Exclude<ContentPage, "publications">;
type ContentPageProps = {
  page: ContentTab;
  params: Record<string, string | string[] | undefined>;
};

const slug = (section: Section) => section.toLowerCase().replaceAll("_", "-");

/** Un carnet de contenu (agenda, forces, faiblesses, plans) : une section par onglet. */
export async function CompassContentPage({ page, params }: ContentPageProps) {
  const { entries } = await getCompassContent(page);
  const [t, tEntries, kit] = await Promise.all([
    getTranslations("coulisses.compass"),
    getTranslations("coulisses.compass.entries"),
    entryKit(),
  ]);
  const sections: readonly Section[] = CONTENT_PAGES[page];
  const linked = linkedEntry(params.voir);
  const section =
    sections.find((value) => slug(value) === params.section) ??
    entries.find((entry) => entry.id === linked)?.section ??
    sections[0]!;
  const inSection = (value: Section) => entries.filter((entry) => entry.section === value);
  const shown = inSection(section);

  return (
    <Journal
      title={t(`tabs.${page}`)}
      copy={await journalCopy(tEntries("search"))}
      initial={linked}
      chapters={<NotebookChapters current={page} />}
      tabs={
        sections.length > 1 ? (
          <Tabs
            label={t(`pages.${page}.title`)}
            items={sections.map((value) => ({
              key: value,
              href: `/coulisses/boussole/${page}?section=${slug(value)}`,
              label: tEntries(`sections.${value as "AGENDA"}.short`),
              count: inSection(value).length,
              current: value === section,
            }))}
          />
        ) : undefined
      }
      tools={kit.add(section, shown)}
      empty={
        <>
          <p>{tEntries("empty")}</p>
          {kit.add(section, shown, true)}
        </>
      }
      groups={kit.groups(section, shown)}
    />
  );
}

/** Le titre d'onglet d'un carnet de contenu. */
export async function contentPageTitle(page: ContentTab): Promise<string> {
  const t = await getTranslations({ locale: "fr", namespace: `coulisses.compass.pages.${page}` });
  return t("meta");
}
