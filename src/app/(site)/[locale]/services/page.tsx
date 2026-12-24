import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { GameView } from "@/components/game/game-view";
import { Icon } from "@/components/game/icon";
import { craftScene } from "@/components/game/images";
import { Picture } from "@/components/game/picture";
import { still } from "@/components/game/sprite";
import { serviceCraft } from "@/content/crafts";
import { SERVICES } from "@/content/services";
import { Link } from "@/i18n/link";
import { pageLocale } from "@/i18n/locale";
import { localizedPath } from "@/i18n/paths";
import { alternates } from "@/lib/seo/alternates";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/services">): Promise<Metadata> {
  const locale = await pageLocale(params);
  const t = await getTranslations({ locale, namespace: "services.meta" });
  return {
    title: t("title"),
    description: t("description"),
    alternates: alternates(locale, "/services"),
  };
}

/** Les services, comme un choix de combattant : une tenue par façon de travailler ensemble. */
export default async function ServicesPage({ params }: PageProps<"/[locale]/services">) {
  const locale = await pageLocale(params);
  const t = await getTranslations("services");
  const tn = await getTranslations("nav");

  return (
    <GameView
      name="services"
      className="v-services"
      labelledBy="titre-services"
      previous={{
        href: localizedPath("/", locale),
        label: tn("crafts"),
        icon: <Icon name="compass" />,
      }}
      next={{
        href: localizedPath("/contact", locale),
        label: tn("contact"),
        icon: <Icon name="message-bolt" />,
      }}
    >
      <header>
        <h1 id="titre-services">{t("index.title")}</h1>
        <p>{t("index.lead")}</p>
      </header>
      <ul className="combattants">
        {SERVICES.map((service) => {
          const craft = serviceCraft(service.slug);
          return (
            <li key={service.slug}>
              <Link href={`/services/${service.slug}`} data-n data-sound="ouvre">
                <span className="cbt-d">
                  <Picture src={craftScene(craft.outfit)} alt="" size={1000} eager />
                </span>
                <span className="ch une" style={still(craft.outfit, craft.pose)} aria-hidden />
                <span className="cbt-t">
                  <h2>{t(`items.${service.slug}.name`)}</h2>
                  <span>{t(`items.${service.slug}.short`)}</span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </GameView>
  );
}
