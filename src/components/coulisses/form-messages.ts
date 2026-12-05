import { getTranslations } from "next-intl/server";
import type { FormMessages } from "./action-form";

/** Les textes communs des formulaires des Coulisses, passés aux composants client. */
export async function formMessages(saved?: string): Promise<FormMessages> {
  const t = await getTranslations("coulisses.form");
  return {
    saving: t("saving"),
    saved,
    errors: { invalid: t("errors.invalid"), notFound: t("errors.notFound") },
  };
}
