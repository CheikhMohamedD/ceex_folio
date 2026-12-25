import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { GameView } from "@/components/game/game-view";
import { Icon } from "@/components/game/icon";
import { stillUrl } from "@/components/game/sprite";
import { CRAFTS } from "@/content/crafts";
import { Wheel } from "@/features/crafts/wheel";
import { Loader } from "@/features/intro/loader";
import { JsonLd, profilePageSchema } from "@/features/seo/json-ld";
import { pageLocale } from "@/i18n/locale";
import { localizedPath } from "@/i18n/paths";
import { alternates } from "@/lib/seo/alternates";

export async function generateMetadata({ params }: PageProps<"/[locale]">): Promise<Metadata> {
  const locale = await pageLocale(params);
  const t = await getTranslations({ locale, namespace: "home.meta" });
  return { title: { absolute: t("title") }, alternates: alternates(locale, "/") };
}

/** Accueil : Cheikh au centre de ses sept métiers. */
export default async function HomePage({ params }: PageProps<"/[locale]">) {
  const locale = await pageLocale(params);
  const t = await getTranslations("home");
  const tc = await getTranslations("crafts.items");
  const tl = await getTranslations("loader");
  const tn = await getTranslations("nav");
  const schema = await profilePageSchema(locale);

  return (
    <>
      <JsonLd data={schema} />
      {/* L'image principale de l'écran, connue du navigateur avant tout JavaScript. */}
      <link
        rel="preload"
        as="image"
        href={stillUrl("full", 0)}
        media="(max-width: 900px)"
        fetchPriority="high"
      />
      <link
        rel="preload"
        as="image"
        href="/jeu/heros.webp"
        media="(min-width: 901px)"
        fetchPriority="high"
      />
      <Loader
        outfits={CRAFTS.map(({ outfit, pose }) => ({ outfit, pose }))}
        copy={{
          steps: (["run", "shoes", "outfit", "fog", "almost"] as const).map((key) =>
            tl(`steps.${key}`),
          ),
          ready: tl("steps.ready"),
          start: tl("start"),
        }}
      />
      <GameView
        name="crafts"
        className="v-metiers"
        labelledBy="titre-metiers"
        next={{
          href: localizedPath("/projets", locale),
          label: tn("projects"),
          icon: <Icon name="stack-2" />,
        }}
      >
        <Wheel
          crafts={CRAFTS.map((craft) => ({
            slug: craft.slug,
            href: localizedPath(`/metiers/${craft.slug}`, locale),
            outfit: craft.outfit,
            pose: craft.pose,
            name: tc(`${craft.slug}.name`),
            text: tc(`${craft.slug}.text`),
          }))}
          links={{
            contact: localizedPath("/contact", locale),
            projects: localizedPath("/projets", locale),
          }}
          copy={{
            lead: t("lead"),
            start: t("start"),
            projects: t("projects"),
            wheel: t("wheel"),
            portrait: t("portrait"),
            seeCraft: t("seeCraft"),
            turn: t("turn"),
          }}
        >
          <p className="lieu">{t("place")}</p>
          <h1 id="titre-metiers" lang="en">
            <span>{t("motto.one")}</span> <span>{t("motto.two")}</span>{" "}
            <span className="gr">{t("motto.three")}</span>
          </h1>
        </Wheel>
      </GameView>
    </>
  );
}
