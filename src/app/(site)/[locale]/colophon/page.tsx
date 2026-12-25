import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { GameView } from "@/components/game/game-view";
import { Icon } from "@/components/game/icon";
import { Dividers } from "@/features/colophon/dividers";
import { Engine } from "@/features/colophon/engine";
import { Palette } from "@/features/colophon/palette";
import { Pieces } from "@/features/colophon/pieces";
import { Scores } from "@/features/colophon/scores";
import { Shapes } from "@/features/colophon/shapes";
import { Typography } from "@/features/colophon/typography";
import { pageLocale } from "@/i18n/locale";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations({ locale: "fr", namespace: "colophon.meta" });
  return {
    title: t("title"),
    description: t("description"),
    // Le colophon n'existe qu'en français : la version anglaise du site y renvoie.
    alternates: { canonical: "/colophon" },
  };
}

/** L'arrière-boutique du jeu : ses couleurs, ses pièces, son moteur et ses scores. */
export default async function ColophonPage({ params }: PageProps<"/[locale]/colophon">) {
  // Le colophon reste en français : sa version anglaise n'existe pas.
  if ((await pageLocale(params)) !== "fr") notFound();
  const t = await getTranslations("colophon");
  const section = (key: "palette" | "typography" | "shapes" | "pieces" | "engine" | "scores") => ({
    title: t(`${key}.title`),
    intro: t(`${key}.intro`),
  });

  return (
    <GameView name="colophon" className="v-colophon" labelledBy="titre-colophon">
      <Dividers
        heading={
          <header>
            <h1 id="titre-colophon">{t("title")}</h1>
            <p>{t("lead")}</p>
          </header>
        }
        label={t("toc")}
        dividers={[
          {
            id: "palette",
            icon: <Icon name="palette" />,
            tone: "ocre",
            content: <Palette />,
            ...section("palette"),
          },
          {
            id: "typographie",
            icon: <Icon name="typography" />,
            tone: "bleu",
            content: <Typography />,
            ...section("typography"),
          },
          {
            id: "formes",
            icon: <Icon name="octagon" />,
            tone: "rouille",
            content: <Shapes />,
            ...section("shapes"),
          },
          {
            id: "pieces",
            icon: <Icon name="puzzle" />,
            tone: "or",
            content: <Pieces />,
            ...section("pieces"),
          },
          {
            id: "moteur",
            icon: <Icon name="engine" />,
            tone: "ardoise",
            content: <Engine />,
            ...section("engine"),
          },
          {
            id: "mesures",
            icon: <Icon name="gauge" />,
            tone: "sarcelle",
            content: <Scores />,
            ...section("scores"),
          },
        ]}
      />
    </GameView>
  );
}
