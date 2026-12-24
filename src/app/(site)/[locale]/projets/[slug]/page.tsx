import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import type { CSSProperties } from "react";
import { Icon } from "@/components/game/icon";
import { ProjectPicture } from "@/components/game/project-picture";
import { stillUrl } from "@/components/game/sprite";
import { Striker } from "@/components/game/striker";
import { craftOf, craftsOf } from "@/content/crafts";
import { getCaseStudies, getCaseStudy } from "@/content/projects/load";
import { isProjectSlug, PROJECTS } from "@/content/projects/registry";
import { OpenFolder } from "@/features/binder/open-folder";
import { toolLabels } from "@/features/binder/tools";
import { caseStudySchema, JsonLd } from "@/features/seo/json-ld";
import { Link } from "@/i18n/link";
import { pageLocale } from "@/i18n/locale";
import { localizedPath } from "@/i18n/paths";
import { alternates } from "@/lib/seo/alternates";

export function generateStaticParams() {
  return PROJECTS.map((project) => ({ slug: project.slug }));
}

async function load(params: PageProps<"/[locale]/projets/[slug]">["params"]) {
  const locale = await pageLocale(params);
  const { slug } = await params;
  if (!isProjectSlug(slug)) notFound();
  return { locale, study: await getCaseStudy(slug, locale) };
}

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/projets/[slug]">): Promise<Metadata> {
  const { locale, study } = await load(params);
  return {
    title: study.meta.title,
    description: study.meta.description,
    alternates: alternates(locale, `/projets/${study.slug}`),
    openGraph: { type: "article", title: study.meta.title, description: study.meta.description },
  };
}

const TILTS = [-2.4, 1.6, -1];
const tilt = (index: number) => ({ "--r": `${TILTS[index]}deg` }) as CSSProperties;

/** Un dossier ouvert : les images, l'équipement, la fiche, et deux dossiers voisins. */
export default async function ProjectPage({ params }: PageProps<"/[locale]/projets/[slug]">) {
  const { locale, study } = await load(params);
  const t = await getTranslations("project");
  const tc = await getTranslations("crafts.items");
  const tk = await getTranslations("commands");
  const schema = await caseStudySchema(study, locale);
  const studies = await getCaseStudies(locale);

  const index = studies.findIndex((other) => other.slug === study.slug);
  const previous = studies[(index + studies.length - 1) % studies.length]!;
  const next = studies[(index + 1) % studies.length]!;
  const crafts = craftsOf(study);
  const main = craftOf(study.craft);
  const tools = await toolLabels(study.tools);

  /** Les dossiers les plus proches : ceux qui partagent le plus de métiers. */
  const shared = (other: (typeof studies)[number]) =>
    craftsOf(other).filter((craft) => crafts.some((own) => own.slug === craft.slug)).length;
  const related = studies
    .filter((other) => other.slug !== study.slug)
    .sort((a, b) => shared(b) - shared(a))
    .slice(0, 2);
  const icon = (project: (typeof studies)[number]) => <Icon name={craftOf(project.craft).icon} />;
  const side = (project: (typeof studies)[number]) => ({
    href: localizedPath(`/projets/${project.slug}`, locale),
    label: project.meta.title,
    icon: icon(project),
  });

  return (
    <OpenFolder
      key={study.slug}
      slug={study.slug}
      tone={study.tone}
      binderHref={localizedPath("/projets", locale)}
      previous={side(previous)}
      next={side(next)}
      commands={[
        { keys: ["←", "→"], label: tk("nextFolder") },
        { keys: ["↑", "↓"], label: tk("move") },
        { keys: [tk("keys.escape")], label: tk("closeFolder") },
      ]}
      tabs={
        <>
          <nav className="d-ong" aria-label={t("otherFolders")}>
            {studies.map((project) => (
              <Link
                key={project.slug}
                href={`/projets/${project.slug}`}
                className={`ong t-${project.tone}`}
                aria-current={project.slug === study.slug ? "page" : undefined}
                data-sound="page"
              >
                {icon(project)}
                <b>{project.meta.title}</b>
              </Link>
            ))}
          </nav>
          <div className="d-cmd">
            <Link
              href={`/projets/${previous.slug}`}
              data-sound="page"
              aria-label={t("previous", { name: previous.meta.title })}
            >
              <Icon name="chevron-left" />
            </Link>
            <Link
              href={`/projets/${next.slug}`}
              data-sound="page"
              aria-label={t("next", { name: next.meta.title })}
            >
              <Icon name="chevron-right" />
            </Link>
            <Link href="/projets" className="d-x" data-sound="ferme" aria-label={t("close")}>
              <Icon name="x" />
            </Link>
          </div>
        </>
      }
    >
      <JsonLd data={schema} />
      {/* Cheikh en tenue est l'image principale du dossier. */}
      <link rel="preload" as="image" href={stillUrl(main.outfit, 0)} fetchPriority="high" />
      <article aria-labelledby="titre-projet">
        <div className="fe-h">
          <div className="fe-g">
            <p className="fe-s">
              <span>{study.meta.type}</span>
              {study.inProgress ? <span className="tampon">{study.meta.type}</span> : null}
              <span className="fe-no">
                {t("position", { current: index + 1, total: studies.length })}
              </span>
            </p>
            <h1 id="titre-projet">{study.meta.title}</h1>
            <p className="fe-l">{study.meta.summary}</p>
            <ul className="fe-m" aria-label={t("crafts")}>
              {crafts.map((craft) => (
                <li key={craft.slug}>
                  <Link href={`/metiers/${craft.slug}`} data-n>
                    <Icon name={craft.icon} />
                    {tc(`${craft.slug}.name`)}
                  </Link>
                </li>
              ))}
            </ul>
            <div className="actes">
              <Link
                className="btn or"
                href={`/contact/parcours?projet=${main.projectType}`}
                prefetch={false}
              >
                <Icon name="swords" />
                {t("similar")}
              </Link>
            </div>
          </div>
          <div className="fe-v">
            {study.pictures.map((picture, i) => (
              <figure key={picture} style={tilt(i)}>
                <ProjectPicture name={picture} alt={study.meta.captions[i] ?? ""} />
                <figcaption>{study.meta.captions[i]}</figcaption>
              </figure>
            ))}
          </div>
        </div>

        <section className="grp">
          <h2 className="gr-o">{t("tools")}</h2>
          <div className="gr-p jeu">
            {study.meta.figure ? (
              <p className="fe-f">
                <b>{study.meta.figure.value}</b>
                {study.meta.figure.label}
              </p>
            ) : null}
            <ul className="outils">
              {tools.map((tool) => (
                <li key={tool}>{tool}</li>
              ))}
            </ul>
            <span className="fe-c">
              <Striker outfit={main.outfit} rest={0} label={t("strike")} />
            </span>
          </div>
        </section>

        <section className="grp">
          <h2 className="gr-o">{t("sheet")}</h2>
          <div className="gr-p">
            <div className="fe-x">
              <study.Content components={{ p: "p" }} />
            </div>
            <h3>{t("takeaways")}</h3>
            <ul className="fe-k">
              {study.meta.takeaways.map((point) => (
                <li key={point.title}>
                  <b>{point.title}</b>
                  {point.text}
                </li>
              ))}
            </ul>
          </div>
        </section>
      </article>

      <section className="voir" aria-labelledby="titre-voisins">
        <h2 id="titre-voisins">{t("sameBinder")}</h2>
        <div>
          {related.map((project) => (
            <Link
              key={project.slug}
              className={`mini t-${project.tone}`}
              href={`/projets/${project.slug}`}
              data-n
              data-sound="ouvre"
            >
              <span className="ong">
                {icon(project)}
                <b>{project.meta.title}</b>
              </span>
              <span>
                <b>{project.meta.type}</b>
                {project.meta.summary}
              </span>
            </Link>
          ))}
        </div>
      </section>
    </OpenFolder>
  );
}
