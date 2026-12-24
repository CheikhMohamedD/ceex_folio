import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { GameView } from "@/components/game/game-view";
import { Icon } from "@/components/game/icon";
import { DoorButton } from "@/features/arena/door-button";
import { pageLocale } from "@/i18n/locale";
import { localizedPath } from "@/i18n/paths";
import { alternates } from "@/lib/seo/alternates";
import { SITE } from "@/lib/site";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/contact">): Promise<Metadata> {
  const locale = await pageLocale(params);
  const t = await getTranslations({ locale, namespace: "contact.meta" });
  return {
    title: t("title"),
    description: t("description"),
    alternates: alternates(locale, "/contact"),
  };
}

/** Deux portes : les liens directs, ou cadrer son projet contre le flou. */
export default async function ContactPage({ params }: PageProps<"/[locale]/contact">) {
  const locale = await pageLocale(params);
  const t = await getTranslations("contact");
  const tn = await getTranslations("nav");

  return (
    <GameView
      name="contact"
      className="v-contact"
      labelledBy="titre-contact"
      previous={{
        href: localizedPath("/projets", locale),
        label: tn("projects"),
        icon: <Icon name="stack-2" />,
      }}
    >
      {/* Le flou est l'image principale : connu du navigateur avant la feuille de style. */}
      <link rel="preload" as="image" href="/jeu/poses/flou-0.webp" fetchPriority="high" />
      <header>
        <h1 id="titre-contact">{t("doors.title")}</h1>
        <p>{t("doors.promise", { hours: SITE.responseHours })}</p>
      </header>
      <div className="portes">
        <section className="porte p1" aria-labelledby="porte-1">
          <h2 id="porte-1">{t("doors.direct.title")}</h2>
          <p>{t("doors.direct.text")}</p>
          <ul className="liens">
            <li>
              <a href={`https://wa.me/${SITE.whatsapp}`} target="_blank" rel="noopener" data-n>
                <Icon name="brand-whatsapp" />
                <span>
                  <b>WhatsApp</b>
                  {SITE.whatsappDisplay}
                </span>
              </a>
            </li>
            <li>
              <a href={`mailto:${SITE.email}`} data-n>
                <Icon name="mail" />
                <span>
                  <b>Email</b>
                  {SITE.email}
                </span>
              </a>
            </li>
            <li className="duo">
              <a href={SITE.github} target="_blank" rel="noopener" data-n>
                <Icon name="brand-github" />
                <span>
                  <b>GitHub</b>
                </span>
              </a>
              <a href={SITE.linkedin} target="_blank" rel="noopener" data-n>
                <Icon name="brand-linkedin" />
                <span>
                  <b>LinkedIn</b>
                </span>
              </a>
            </li>
          </ul>
        </section>
        <section className="porte p2" aria-labelledby="porte-2">
          <div className="cap-v" aria-hidden>
            <span className="fl vit" />
            <i />
            <i />
            <i />
          </div>
          <h2 id="porte-2">{t("doors.guided.title")}</h2>
          <p>{t("doors.guided.text")}</p>
          <DoorButton
            href={localizedPath("/contact/parcours", locale)}
            labels={{
              start: t("doors.guided.start"),
              resume: t("doors.guided.resume"),
              review: t("doors.guided.review"),
            }}
          />
        </section>
      </div>
    </GameView>
  );
}
