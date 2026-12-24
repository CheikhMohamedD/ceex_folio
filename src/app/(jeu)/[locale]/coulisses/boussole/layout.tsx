import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { fontVariables } from "@/app/fonts";
import { pageLocale } from "@/i18n/locale";
import "@/features/compass-game/icons.css";
import "@/features/compass-game/compass-game.css";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations({ locale: "fr", namespace: "coulisses.game" });
  return { title: t("title"), robots: { index: false, follow: false } };
}

export const viewport: Viewport = {
  viewportFit: "cover",
  colorScheme: "dark",
  themeColor: "#14223a",
};

export function generateStaticParams() {
  return [{ locale: "fr" }];
}

/**
 * La Boussole a sa propre page HTML : sa feuille de style et son moteur prennent tout
 * l'écran, sans rien partager avec le site. En français seulement, comme les Coulisses.
 */
export default async function GameLayout({
  children,
  params,
}: LayoutProps<"/[locale]/coulisses/boussole">) {
  if ((await pageLocale(params)) !== "fr") notFound();
  return (
    <html lang="fr" className={fontVariables}>
      <body>{children}</body>
    </html>
  );
}
