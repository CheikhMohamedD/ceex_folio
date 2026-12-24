import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/link";
import { cn } from "@/lib/cn";

export const COMPASS_TABS = [
  { key: "game", href: "/coulisses/boussole" },
  { key: "projects", href: "/coulisses/boussole/reves" },
  { key: "tasks", href: "/coulisses/boussole/taches" },
  { key: "posts", href: "/coulisses/boussole/publications" },
  { key: "agenda", href: "/coulisses/boussole/agenda" },
  { key: "forces", href: "/coulisses/boussole/forces" },
  { key: "faiblesses", href: "/coulisses/boussole/faiblesses" },
  { key: "plans", href: "/coulisses/boussole/plans" },
] as const;
/** Le jeu a sa propre page : aucun onglet d’ici ne le montre comme ouvert. */
export type CompassTab = Exclude<(typeof COMPASS_TABS)[number]["key"], "game">;

/** Les onglets de la Boussole, sous l'en-tête des Coulisses. Défilent au téléphone. */
export async function CompassTabs({ current }: { current: CompassTab }) {
  const t = await getTranslations("coulisses.compass.tabs");
  return (
    <nav aria-label={t("label")} className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
      <ul className="flex w-max gap-1 border-b border-rule sm:w-auto sm:flex-wrap">
        {COMPASS_TABS.map((tab) => (
          <li key={tab.key}>
            <Link
              href={tab.href}
              aria-current={tab.key === current ? "page" : undefined}
              className={cn(
                "inline-flex min-h-11 items-center px-3 text-[0.9375rem] font-semibold whitespace-nowrap",
                tab.key === current
                  ? "-mb-px border-b-[3px] border-stamp-strong text-ink"
                  : "text-ink-soft hover:text-ink",
              )}
            >
              {t(tab.key)}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
