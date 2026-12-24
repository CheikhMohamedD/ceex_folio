import { ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { GameView } from "@/components/game/game-view";
import { isCraftSlug } from "@/content/craft-slugs";
import { craftOf, CRAFTS } from "@/content/crafts";
import { getCaseStudy } from "@/content/projects/load";
import { toolLabels } from "@/features/binder/tools";
import { CraftStage } from "@/features/crafts/craft-stage";
import { Link } from "@/i18n/link";
import { pageLocale } from "@/i18n/locale";
import { localizedPath } from "@/i18n/paths";
import { alternates } from "@/lib/seo/alternates";

export function generateStaticParams() {
  return CRAFTS.map((craft) => ({ slug: craft.slug }));
}

async function load(params: PageProps<"/[locale]/metiers/[slug]">["params"]) {
  const locale = await pageLocale(params);
  const { slug } = await params;
  if (!isCraftSlug(slug)) notFound();
  return { locale, craft: craftOf(slug) };
}

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/metiers/[slug]">): Promise<Metadata> {
  const { locale, craft } = await load(params);
  const t = await getTranslations({ locale, namespace: "crafts" });
  return {
    title: t("titleTemplate", { name: t(`items.${craft.slug}.name`) }),
    description: t(`items.${craft.slug}.text`),
    alternates: alternates(locale, `/metiers/${craft.slug}`),
  };
}

/** La fiche d'un métier : la tenue, le coup signature, l'équipement et les projets. */
export default async function CraftPage({ params }: PageProps<"/[locale]/metiers/[slug]">) {
  const { locale, craft } = await load(params);
  const t = await getTranslations("crafts");
  const ts = await getTranslations("services.items");
  const index = CRAFTS.findIndex((item) => item.slug === craft.slug);
  const previous = CRAFTS[(index + CRAFTS.length - 1) % CRAFTS.length]!;
  const next = CRAFTS[(index + 1) % CRAFTS.length]!;
  const name = t(`items.${craft.slug}.name`);
  const tools = await toolLabels(craft.tools);
  const projects = await Promise.all(craft.projects.map((slug) => getCaseStudy(slug, locale)));
  const neighbour = (item: (typeof CRAFTS)[number]) => ({
    href: localizedPath(`/metiers/${item.slug}`, locale),
    label: t(`items.${item.slug}.name`),
    icon: <item.icon aria-hidden />,
  });
  const fight = `/contact/parcours?projet=${craft.projectType}`;

  return (
    <GameView
      name="craft"
      className="v-fiche"
      labelledBy="titre-fiche"
      previous={neighbour(previous)}
      next={neighbour(next)}
    >
      <CraftStage
        slug={craft.slug}
        outfit={craft.outfit}
        pose={craft.pose}
        index={index}
        copy={{
          move: t(`items.${craft.slug}.move`),
          hit: t("hit", { name }),
          tap: t("tap"),
          combo: t("combo"),
          hits: [1, 2, 3, 4, 5, 6].map((count) => t("hits", { count })),
        }}
      />
      <div className="corps">
        <p className="fil">
          <Link href="/" data-n>
            {t("back")}
          </Link>
          <span>{t("position", { current: index + 1, total: CRAFTS.length })}</span>
        </p>
        <h1 id="titre-fiche">{name}</h1>
        <p className="chapo">{t(`items.${craft.slug}.text`)}</p>
        <h2>{t("tools")}</h2>
        <ul className="outils">
          {tools.map((tool) => (
            <li key={tool}>{tool}</li>
          ))}
        </ul>
        <h2>{t("projects")}</h2>
        <ul className="quetes">
          {projects.map((project) => {
            const Icon = craftOf(project.craft).icon;
            return (
              <li key={project.slug}>
                <Link href={`/projets/${project.slug}`} data-n data-sound="ouvre">
                  <i aria-hidden>
                    <Icon />
                  </i>
                  <span>
                    <b>{project.meta.title}</b>
                    {project.meta.summary}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
        <div className="actes">
          <Link className="btn or" href={fight} prefetch={false}>
            {t("start")}
          </Link>
          {craft.service ? (
            <Link className="btn" href={`/services/${craft.service}`}>
              {ts(`${craft.service}.name`)}
              <ArrowRight aria-hidden />
            </Link>
          ) : null}
        </div>
      </div>
      <nav className="autres" aria-label={t("others")}>
        <Link href={`/metiers/${previous.slug}`} data-n data-turn="-1">
          <ChevronLeft aria-hidden />
          <span>{t(`items.${previous.slug}.name`)}</span>
        </Link>
        <Link href={`/metiers/${next.slug}`} data-n data-turn="1">
          <span>{t(`items.${next.slug}.name`)}</span>
          <ChevronRight aria-hidden />
        </Link>
      </nav>
    </GameView>
  );
}
