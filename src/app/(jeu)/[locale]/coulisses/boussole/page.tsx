import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { CompassGame } from "@/features/compass-game/compass-game";
import { getGame } from "@/features/compass-game/queries";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations({ locale: "fr", namespace: "coulisses.game" });
  return { title: { absolute: t("title") } };
}

async function Game() {
  return <CompassGame initial={await getGame()} />;
}

/** La Boussole : la vie de Cheikh en quêtes et en boss, pour lui seul. */
export default async function CompassGamePage() {
  const t = await getTranslations({ locale: "fr", namespace: "coulisses.game" });
  return (
    <Suspense
      fallback={
        <p className="ouverture" role="status">
          <b>{t("name")}</b>
          <span>{t("loading")}</span>
        </p>
      }
    >
      <Game />
    </Suspense>
  );
}
