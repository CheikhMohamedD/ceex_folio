import { Compass, MessageCircleMore } from "lucide-react";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { GameView } from "@/components/game/game-view";
import { craftOf, CRAFTS, craftsOf } from "@/content/crafts";
import { getCaseStudies } from "@/content/projects/load";
import { Binder } from "@/features/binder/binder";
import { pageLocale } from "@/i18n/locale";
import { localizedPath } from "@/i18n/paths";
import { alternates } from "@/lib/seo/alternates";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/projets">): Promise<Metadata> {
  const locale = await pageLocale(params);
  const t = await getTranslations({ locale, namespace: "project.meta" });
  return {
    title: t("title"),
    description: t("description"),
    alternates: alternates(locale, "/projets"),
  };
}

/** Les projets, rangés dans un classeur. */
export default async function ProjectsPage({ params }: PageProps<"/[locale]/projets">) {
  const locale = await pageLocale(params);
  const t = await getTranslations("project");
  const tc = await getTranslations("crafts.items");
  const tn = await getTranslations("nav");
  const projects = await getCaseStudies(locale);

  return (
    <GameView
      name="projects"
      className="v-projets"
      labelledBy="titre-projets"
      previous={{
        href: localizedPath("/", locale),
        label: tn("crafts"),
        icon: <Compass aria-hidden />,
      }}
      next={{
        href: localizedPath("/contact", locale),
        label: tn("contact"),
        icon: <MessageCircleMore aria-hidden />,
      }}
    >
      <Binder
        title={t("title")}
        copy={{ binder: t("binder"), filter: t("filter") }}
        filters={CRAFTS.map((craft) => ({
          slug: craft.slug,
          name: tc(`${craft.slug}.name`),
          count: projects.filter((project) => craftsOf(project).some((c) => c.slug === craft.slug))
            .length,
        }))}
        folders={projects.map((project) => {
          const craft = craftOf(project.craft);
          return {
            slug: project.slug,
            href: localizedPath(`/projets/${project.slug}`, locale),
            name: project.meta.title,
            type: project.meta.type,
            summary: project.meta.summary,
            tone: project.tone,
            icon: <craft.icon aria-hidden />,
            outfit: craft.outfit,
            pose: craft.pose,
            figure: project.meta.figure,
            pictures: project.pictures,
            crafts: craftsOf(project).map((item) => item.slug),
          };
        })}
      />
    </GameView>
  );
}
