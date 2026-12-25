import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getFormatter, getTranslations } from "next-intl/server";
import { Icon } from "@/components/game/icon";
import { getPost, getPosts, postSlugs, type Post } from "@/content/blog/load";
import { OpenFolder } from "@/features/binder/open-folder";
import { postTone } from "@/features/blog/tone";
import { blogPostingSchema, JsonLd } from "@/features/seo/json-ld";
import { Link } from "@/i18n/link";
import { pageLocale } from "@/i18n/locale";
import { localizedPath } from "@/i18n/paths";
import { routing } from "@/i18n/routing";

export function generateStaticParams() {
  const slugs = new Set(routing.locales.flatMap((locale) => postSlugs(locale)));
  return [...slugs].map((slug) => ({ slug }));
}

async function load(params: PageProps<"/[locale]/blog/[slug]">["params"]) {
  const locale = await pageLocale(params);
  const { slug } = await params;
  const post = await getPost(slug, locale);
  if (!post) notFound();
  return { locale, post };
}

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/blog/[slug]">): Promise<Metadata> {
  const { locale, post } = await load(params);
  const path = `/blog/${post.slug}`;
  return {
    title: post.meta.title,
    description: post.meta.description,
    alternates: { canonical: locale === "fr" ? path : `/${locale}${path}` },
    openGraph: {
      type: "article",
      title: post.meta.title,
      description: post.meta.description,
      publishedTime: post.meta.date,
      modifiedTime: post.meta.updated ?? post.meta.date,
    },
    ...(post.meta.draft ? { robots: { index: false } } : {}),
  };
}

/** Un article : le dossier ouvert des projets, avec le texte sur la feuille. */
export default async function PostPage({ params }: PageProps<"/[locale]/blog/[slug]">) {
  const { locale, post } = await load(params);
  const t = await getTranslations("blog");
  const tk = await getTranslations("commands");
  const format = await getFormatter();
  const date = (value: string) => format.dateTime(new Date(value), { dateStyle: "long" });
  const schema = await blogPostingSchema({ slug: post.slug, ...post.meta }, locale);
  const posts = await getPosts(locale);
  const index = posts.findIndex((other) => other.slug === post.slug);
  const several = posts.length > 1;
  const previous = several ? posts[(index + posts.length - 1) % posts.length] : undefined;
  const next = several ? posts[(index + 1) % posts.length] : undefined;
  const others = posts.filter((other) => other.slug !== post.slug).slice(0, 2);
  const tone = (other: Post) => postTone(posts.indexOf(other));
  const side = (other: Post) => ({
    href: localizedPath(`/blog/${other.slug}`, locale),
    label: other.meta.title,
    icon: <Icon name="pencil" />,
  });
  const { Content } = post;

  return (
    <OpenFolder
      key={post.slug}
      slug={post.slug}
      tone={postTone(index)}
      binderHref={localizedPath("/blog", locale)}
      previous={previous && side(previous)}
      next={next && side(next)}
      commands={[
        ...(several ? [{ keys: ["←", "→"], label: t("nextPost") }] : []),
        { keys: ["↑", "↓"], label: t("scroll") },
        { keys: [tk("keys.escape")], label: t("back") },
      ]}
      tabs={
        <>
          <nav className="d-ong" aria-label={t("others")}>
            {posts.map((other) => (
              <Link
                key={other.slug}
                href={`/blog/${other.slug}`}
                className={`ong t-${tone(other)}`}
                aria-current={other.slug === post.slug ? "page" : undefined}
                data-sound="page"
              >
                <Icon name="pencil" />
                <b>{other.meta.title}</b>
              </Link>
            ))}
          </nav>
          <div className="d-cmd">
            {previous && next ? (
              <>
                <Link
                  href={`/blog/${previous.slug}`}
                  data-sound="page"
                  aria-label={t("previous", { title: previous.meta.title })}
                >
                  <Icon name="chevron-left" />
                </Link>
                <Link
                  href={`/blog/${next.slug}`}
                  data-sound="page"
                  aria-label={t("next", { title: next.meta.title })}
                >
                  <Icon name="chevron-right" />
                </Link>
              </>
            ) : null}
            <Link href="/blog" className="d-x" data-sound="ferme" aria-label={t("back")}>
              <Icon name="x" />
            </Link>
          </div>
        </>
      }
    >
      <JsonLd data={schema} />
      <i className="lecture" aria-hidden />
      <article className="lire" aria-labelledby="titre-article">
        <header className="fe-g">
          <p className="fe-s">
            <time dateTime={post.meta.date}>{t("published", { date: date(post.meta.date) })}</time>
            {post.meta.updated ? (
              <span className="fe-no">{t("updated", { date: date(post.meta.updated) })}</span>
            ) : null}
            {post.meta.draft ? <span className="tampon">{t("draft")}</span> : null}
          </p>
          <h1 id="titre-article">{post.meta.title}</h1>
          <p className="fe-l">{post.meta.description}</p>
        </header>
        <div className="lire-t">
          <Content />
        </div>
      </article>
      {others.length > 0 ? (
        <section className="voir" aria-labelledby="titre-autres">
          <h2 id="titre-autres">{t("others")}</h2>
          <div>
            {others.map((other) => (
              <Link
                key={other.slug}
                className={`mini t-${tone(other)}`}
                href={`/blog/${other.slug}`}
                data-n
                data-sound="ouvre"
              >
                <span className="ong">
                  <Icon name="pencil" />
                  <b>{other.meta.title}</b>
                </span>
                <span>
                  <b>{date(other.meta.date)}</b>
                  {other.meta.description}
                </span>
              </Link>
            ))}
          </div>
        </section>
      ) : null}
    </OpenFolder>
  );
}
