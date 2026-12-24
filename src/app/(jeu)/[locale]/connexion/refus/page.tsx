import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import Link from "next/link";
import { Door } from "@/components/coulisses/door";
import { Icon } from "@/components/coulisses/icon";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations({ locale: "fr", namespace: "connexion.refused.meta" });
  return { title: { absolute: t("title") } };
}

/**
 * Refus, et toute erreur de connexion : une page neutre, qui ne dit ni pourquoi ni à
 * qui l'espace est réservé. Le code d'erreur de l'adresse n'est pas lu.
 */
export default async function SignInRefusedPage() {
  const t = await getTranslations({ locale: "fr", namespace: "connexion" });
  return (
    <Door eyebrow={t("masthead")} title={t("refused.title")} text={t("refused.text")}>
      {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- le site public a sa propre page HTML : un lien ordinaire la recharge */}
      <a className="btn or" href="/">
        <Icon name="arrow-left" />
        {t("refused.home")}
      </a>
      <Link className="btn" href="/connexion">
        {t("refused.retry")}
      </Link>
    </Door>
  );
}
