import { getTranslations } from "next-intl/server";
import type { DeleteCopy } from "./delete-panel";

/** Les textes de la question « Supprimer ? », passés au composant client. */
export async function deleteCopy(): Promise<DeleteCopy> {
  const t = await getTranslations("coulisses.form");
  return {
    trigger: t("delete.trigger"),
    eyebrow: t("delete.eyebrow"),
    text: t("delete.text"),
    confirm: t("delete.confirm"),
    cancel: t("delete.cancel"),
    pending: t("delete.pending"),
    done: t("delete.done"),
    close: t("delete.close"),
    failed: t("errors.network"),
  };
}
