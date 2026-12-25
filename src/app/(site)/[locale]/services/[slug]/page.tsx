import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { GameView } from "@/components/game/game-view";
import { Icon } from "@/components/game/icon";
import { craftOf, CRAFTS, serviceCraft } from "@/content/crafts";
import { getCaseStudy } from "@/content/projects/load";
import { isServiceSlug, SERVICE_ITEMS, SERVICES } from "@/content/services";
import { CraftStage } from "@/features/crafts/craft-stage";
import { Link } from "@/i18n/link";
import { pageLocale } from "@/i18n/locale";
import { localizedPath } from "@/i18n/paths";
import { alternates } from "@/lib/seo/alternates";
import { SITE } from "@/lib/site";

export function generateStaticParams() {
  return SERVICES.map((service) => ({ slug: service.slug }));
}

async function load(params: PageProps<"/[locale]/services/[slug]">["params"]) {
  const locale = await pageLocale(params);
  const { slug } = await params;
  if (!isServiceSlug(slug)) notFound();
  return { locale, slug, craft: serviceCraft(slug) };
}

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/services/[slug]">): Promise<Metadata> {
  const { locale, slug } = await load(params);
  const t = await getTranslations({ locale, namespace: "services.items" });
  return {
    title: t(`${slug}.name`),
    description: t(`${slug}.description`),
    alternates: alternates(locale, `/services/${slug}`),
  };
}

/** Un service, en fiche de métier : pour qui, ce que tu reçois, comment on avance, les projets. */
export default async function ServicePage({ params }: PageProps<"/[locale]/services/[slug]">) {
  const { locale, slug, craft } = await load(params);
  const t = await getTranslations("services");
  const tc = await getTranslations("crafts");
  const index = SERVICES.findIndex((item) => item.slug === slug);
  const previous = SERVICES[(index + SERVICES.length - 1) % SERVICES.length]!;
  const next = SERVICES[(index + 1) % SERVICES.length]!;
  const projects = (
    await Promise.all(craft.projects.map((project) => getCaseStudy(project, locale)))
  ).filter((project) => !project.inProgress);
  const neighbour = (item: (typeof SERVICES)[number]) => ({
    href: localizedPath(`/services/${item.slug}`, locale),
    label: t(`items.${item.slug}.name`),
    icon: <Icon name={serviceCraft(item.slug).icon} />,
  });

  return (
    <GameView
      name="craft"
      className="v-fiche v-service"
      labelledBy="titre-service"
      previous={neighbour(previous)}
      next={neighbour(next)}
    >
      <CraftStage
        outfit={craft.outfit}
        pose={craft.pose}
        index={CRAFTS.findIndex((item) => item.slug === craft.slug)}
        copy={{
          move: tc(`items.${craft.slug}.move`),
          hit: tc("hit", { name: tc(`items.${craft.slug}.name`) }),
          tap: tc("tap"),
          combo: tc("combo"),
          hits: [1, 2, 3, 4, 5, 6].map((count) => tc("hits", { count })),
        }}
      />
      <div className="corps">
        <p className="fil">
          <Link href="/services" data-n data-parent>
            {t("back")}
          </Link>
          <span>{tc("position", { current: index + 1, total: SERVICES.length })}</span>
        </p>
        <h1 id="titre-service">{t(`items.${slug}.name`)}</h1>
        <p className="chapo">{t(`items.${slug}.intro`)}</p>
        <h2>{t("forWhom")}</h2>
        <p className="pour">{t(`items.${slug}.forWhom`)}</p>
        <div className="contrat">
          <section aria-labelledby="livrables">
            <h2 id="livrables">{t("deliverables")}</h2>
            <ul className="recu">
              {SERVICE_ITEMS.map((item) => (
                <li key={item}>
                  <Icon name="check" />
                  {t(`items.${slug}.deliverables.${item}`)}
                </li>
              ))}
            </ul>
          </section>
          <section aria-labelledby="etapes">
            <h2 id="etapes">{t("process")}</h2>
            <ol className="etapes">
              {SERVICE_ITEMS.map((item) => (
                <li key={item}>
                  <b aria-hidden>{item}</b>
                  {t(`items.${slug}.steps.${item}`)}
                </li>
              ))}
            </ol>
          </section>
        </div>
        <h2>{t("related")}</h2>
        <ul className="quetes">
          {projects.map((project) => (
            <li key={project.slug}>
              <Link href={`/projets/${project.slug}`} data-n data-sound="ouvre">
                <Icon name={craftOf(project.craft).icon} />
                <span>
                  <b>{project.meta.title}</b>
                  {project.meta.summary}
                </span>
              </Link>
            </li>
          ))}
        </ul>
        <div className="actes">
          <Link
            className="btn or"
            href={`/contact/parcours?projet=${craft.projectType}`}
            prefetch={false}
          >
            {t("start")}
          </Link>
          <span>{t("delay", { hours: SITE.responseHours })}</span>
        </div>
      </div>
      <nav className="autres" aria-label={t("other")}>
        <Link href={`/services/${previous.slug}`} data-n data-turn="-1">
          <Icon name="chevron-left" />
          <span>{t(`items.${previous.slug}.name`)}</span>
        </Link>
        <Link href={`/services/${next.slug}`} data-n data-turn="1">
          <span>{t(`items.${next.slug}.name`)}</span>
          <Icon name="chevron-right" />
        </Link>
      </nav>
    </GameView>
  );
}
