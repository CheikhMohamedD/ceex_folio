import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Door } from "@/components/coulisses/door";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations({ locale: "fr", namespace: "connexion.outage.meta" });
  return { title: { absolute: t("title") } };
}

/**
 * La base ne répond pas : la session ne peut pas être vérifiée, donc rien ne s'ouvre. Le proxy
 * affiche cette page à l'adresse demandée ; « Réessayer » la redemande.
 */
export default async function OutagePage() {
  const t = await getTranslations({ locale: "fr", namespace: "connexion" });
  return (
    <Door eyebrow={t("masthead")} title={t("outage.title")} text={t("outage.text")}>
      <a className="btn or" href="?">
        {t("refused.retry")}
      </a>
    </Door>
  );
}
