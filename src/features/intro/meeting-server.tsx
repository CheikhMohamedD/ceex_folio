import { getLocale, getTranslations } from "next-intl/server";
import { CRAFTS } from "@/content/crafts";
import { localizedPath } from "@/i18n/paths";
import type { Locale } from "@/i18n/routing";
import { MeetingDialog } from "./meeting";

/** La rencontre avec Cheikh, prête sur toutes les pages (bouton bulle de l'en-tête). */
export async function Meeting() {
  const t = await getTranslations("meeting");
  const locale = (await getLocale()) as Locale;
  return (
    <MeetingDialog
      outfits={CRAFTS.map(({ outfit, pose }) => ({ outfit, pose }))}
      links={{
        fight: localizedPath("/contact/parcours", locale),
        projects: localizedPath("/projets", locale),
        crafts: localizedPath("/", locale),
      }}
      copy={{
        label: t("label"),
        name: t("name"),
        skip: t("skip"),
        hello: t("hello"),
        who: t("who"),
        crafts: t("crafts"),
        ask: t("ask"),
        field: t("field"),
        itsMe: t("itsMe"),
        later: t("later"),
        welcome: t("welcome"),
        welcomeName: t.raw("welcomeName") as string,
        project: t("project"),
        seeProjects: t("seeProjects"),
        walk: t("walk"),
      }}
    />
  );
}
