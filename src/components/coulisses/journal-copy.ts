import { getTranslations } from "next-intl/server";
import type { JournalCopy } from "./journal";

/** Les textes du journal ; seule l'invite de recherche change d'une page à l'autre. */
export async function journalCopy(search: string): Promise<JournalCopy> {
  const t = await getTranslations("coulisses.journal");
  return {
    search,
    close: t("close"),
    none: t("none"),
    list: t("list"),
    choose: t("choose"),
    reset: t("reset"),
  };
}

/** « voir » dans l'adresse : la ligne à ouvrir en arrivant. */
export const linkedEntry = (value: unknown) => (typeof value === "string" ? value : undefined);
