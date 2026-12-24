import { clsx } from "clsx";
import type { Metadata } from "next";
import { getFormatter, getTranslations } from "next-intl/server";
import { GameView } from "@/components/game/game-view";
import { Icon } from "@/components/game/icon";
import { Scene } from "@/components/game/scene";
import { EXPLORER_POSE, still } from "@/components/game/sprite";
import { getPosts } from "@/content/blog/load";
import { Binder } from "@/features/binder/binder";
import { postTone } from "@/features/blog/tone";
import { Link } from "@/i18n/link";
import { pageLocale } from "@/i18n/locale";
import { localizedPath } from "@/i18n/paths";
import { alternates } from "@/lib/seo/alternates";

/** Au-delà, la pile prend tout l'écran et Cheikh lui laisse la place. */
const FEW = 4;
/** Au-delà, les dossiers se serrent : le titre et la date suffisent. */
const MANY = 7;

export async function generateMetadata({ params }: PageProps<"/[locale]/blog">): Promise<Metadata> {
  const locale = await pageLocale(params);
  const t = await getTranslations({ locale, namespace: "blog" });
  return {
    title: t("meta.title"),
    description: t("meta.description"),
    alternates: {
      ...alternates(locale, "/blog"),
      types: { "application/rss+xml": locale === "fr" ? "/blog/rss.xml" : "/en/blog/rss.xml" },
    },
  };
}

/** Le blog : le même classeur que les projets, un dossier par article, le plus récent dessus. */
export default async function BlogPage({ params }: PageProps<"/[locale]/blog">) {
  const locale = await pageLocale(params);
  const t = await getTranslations("blog");
  const tn = await getTranslations("nav");
  const format = await getFormatter();
  const posts = await getPosts(locale);
  const rss = (
    <a className="btn" href={locale === "fr" ? "/blog/rss.xml" : "/en/blog/rss.xml"}>
      <Icon name="rss" />
      {t("rss")}
    </a>
  );

  if (posts.length === 0) {
    return (
      <Scene who="talk" speaker={t("title")} title={t("empty")} text={<p>{t("lead")}</p>}>
        <Link className="btn or" href="/projets">
          <Icon name="folders" />
          {t("projects")}
        </Link>
        {rss}
      </Scene>
    );
  }

  return (
    <GameView
      name="blog"
      className={clsx("v-projets v-blog", posts.length > MANY && "serre")}
      labelledBy="titre-blog"
      previous={{
        href: localizedPath("/projets", locale),
        label: tn("projects"),
        icon: <Icon name="folders" />,
      }}
      next={{
        href: localizedPath("/contact", locale),
        label: tn("contact"),
        icon: <Icon name="message-bolt" />,
      }}
    >
      <Binder
        titleId="titre-blog"
        title={t("title")}
        copy={{ binder: t("binder") }}
        aside={
          <>
            <p>{t("lead")}</p>
            {rss}
          </>
        }
        folders={posts.map((post, index) => ({
          slug: post.slug,
          href: localizedPath(`/blog/${post.slug}`, locale),
          name: post.meta.title,
          type: format.dateTime(new Date(post.meta.date), { dateStyle: "long" }),
          summary: post.meta.description,
          tone: postTone(index),
          icon: <Icon name="pencil" />,
          outfit: "explo",
          pose: EXPLORER_POSE.talk,
          pictures: [],
          crafts: [],
        }))}
      />
      {posts.length < FEW ? (
        <span className="ch une bl-c" style={still("explo", EXPLORER_POSE.talk)} aria-hidden />
      ) : null}
    </GameView>
  );
}
