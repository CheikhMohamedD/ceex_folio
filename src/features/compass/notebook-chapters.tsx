import { getTranslations } from "next-intl/server";
import { Chapters } from "@/components/coulisses/chapters";
import type { CoulissesIcon } from "@/components/coulisses/icon";
import { CONTENT_PAGES, type ContentPage } from "@/lib/compass/entries";
import { taskStats } from "@/lib/compass/tasks";
import { getNotebooks } from "./queries";

const NOTEBOOKS = [
  { key: "projets", icon: "target" },
  { key: "reves", icon: "star" },
  { key: "taches", icon: "list-check" },
  { key: "publications", icon: "signature" },
  { key: "agenda", icon: "calendar-check" },
  { key: "forces", icon: "flame" },
  { key: "faiblesses", icon: "eye" },
  { key: "plans", icon: "route" },
] as const satisfies ReadonlyArray<{ key: string; icon: CoulissesIcon }>;
export type Notebook = (typeof NOTEBOOKS)[number]["key"];

/** Les huit carnets de La Boussole, avec ce que chacun contient. */
export async function NotebookChapters({ current }: { current: Notebook }) {
  const [{ counts, tasks }, t] = await Promise.all([
    getNotebooks(),
    getTranslations("coulisses.compass.tabs"),
  ]);
  const stats = taskStats(tasks);
  const inPage = (page: ContentPage) =>
    CONTENT_PAGES[page].reduce((sum, section) => sum + (counts.sections[section] ?? 0), 0);
  const count: Record<Notebook, string> = {
    projets: String(counts.projects),
    reves: String(counts.dreams),
    taches: `${stats.done}/${tasks.length}`,
    publications: `${counts.published}/${counts.posts}`,
    agenda: String(inPage("agenda")),
    forces: String(inPage("forces")),
    faiblesses: String(inPage("faiblesses")),
    plans: String(inPage("plans")),
  };
  return (
    <Chapters
      label={t("label")}
      current={current}
      items={NOTEBOOKS.map(({ key, icon }) => ({
        key,
        icon,
        href: `/coulisses/boussole/${key}`,
        label: t(key),
        count: count[key],
        waiting: key === "taches" && stats.late > 0,
      }))}
    />
  );
}
