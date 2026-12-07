import { getTranslations } from "next-intl/server";
import { formMessages } from "@/components/coulisses/form-messages";
import { CoulissesShell } from "@/components/coulisses/shell";
import { signOut } from "@/features/auth/actions";
import { CONTENT_PAGES, type ContentPage } from "@/lib/compass/entries";
import { CompassTabs } from "./compass-tabs";
import { EntrySection } from "./entry-section";
import { getCompassContent } from "./queries";

type ContentTab = Exclude<ContentPage, "publications">;

/** Une page de contenu de la Boussole : ses sections, toutes modifiables. */
export async function CompassContentPage({ page }: { page: ContentTab }) {
  const { owner, entries } = await getCompassContent(page);
  const [t, tForm] = await Promise.all([
    getTranslations(`coulisses.compass.pages.${page}`),
    getTranslations("coulisses.form"),
  ]);
  const messages = await formMessages(tForm("saved"));
  return (
    <CoulissesShell
      current="compass"
      ownerName={owner.name}
      signOut={signOut}
      title={t("title")}
      lead={t("lead")}
    >
      <CompassTabs current={page} />
      {CONTENT_PAGES[page].map((section) => (
        <EntrySection
          key={section}
          id={section.toLowerCase().replaceAll("_", "-")}
          section={section}
          entries={entries.filter((entry) => entry.section === section)}
          messages={messages}
        />
      ))}
    </CoulissesShell>
  );
}

/** Le titre d'onglet d'une page de contenu. */
export async function contentPageTitle(page: ContentTab): Promise<string> {
  const t = await getTranslations({ locale: "fr", namespace: `coulisses.compass.pages.${page}` });
  return t("meta");
}
