import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Icon } from "@/components/game/icon";
import { Scene } from "@/components/game/scene";
import { Link } from "@/i18n/link";
import { pageLocale } from "@/i18n/locale";
import { SITE } from "@/lib/site";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/contact/merci">): Promise<Metadata> {
  const locale = await pageLocale(params);
  const t = await getTranslations({ locale, namespace: "contact.thanks.meta" });
  // Page d'arrivée après l'envoi : rien à indexer.
  return { title: t("title"), robots: { index: false, follow: true } };
}

/** Après une demande envoyée sans JavaScript : la pose de victoire, comme à la fin du combat. */
export default async function ThanksPage({ params }: PageProps<"/[locale]/contact/merci">) {
  await pageLocale(params);
  const t = await getTranslations("contact.thanks");

  return (
    <Scene
      who="victory"
      speaker={SITE.author.split(" ")[0]!}
      title={t("title")}
      text={<p>{t("text", { hours: SITE.responseHours })}</p>}
    >
      <Link className="btn or" href="/projets">
        <Icon name="folders" />
        {t("projects")}
      </Link>
      <Link className="btn" href="/">
        <Icon name="compass" />
        {t("home")}
      </Link>
    </Scene>
  );
}
