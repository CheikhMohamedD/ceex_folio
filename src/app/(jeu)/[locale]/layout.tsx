import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { fontVariables } from "@/app/fonts";
import { pageLocale } from "@/i18n/locale";
import "@/features/compass-game/icons.css";
import "@/features/compass-game/compass-game.css";
import "@/components/coulisses/coulisses.css";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations({ locale: "fr", namespace: "coulisses.meta" });
  return {
    title: { default: t("title"), template: t("titleTemplate") },
    // Jamais indexées, et absentes du plan du site (robots.ts les exclut aussi).
    robots: { index: false, follow: false },
  };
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
 * Les Coulisses et leur porte : tout y porte l'interface de La Boussole, sa feuille de style
 * comprise, sans rien partager avec le site public. En français seulement. Ce layout ne lit
 * pas la session : chaque page appelle requireOwner() elle-même, car un layout n'est pas
 * rejoué à chaque navigation.
 */
export default async function CoulissesLayout({ children, params }: LayoutProps<"/[locale]">) {
  if ((await pageLocale(params)) !== "fr") notFound();
  return (
    <html lang="fr" className={fontVariables}>
      <body>{children}</body>
    </html>
  );
}
