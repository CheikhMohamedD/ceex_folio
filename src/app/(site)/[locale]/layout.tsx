import type { Metadata, Viewport } from "next";
import { getTranslations } from "next-intl/server";
import { Controls } from "@/components/game/controls";
import { Sea } from "@/components/game/sea";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { Notice } from "@/features/crafts/notice";
import { Meeting } from "@/features/intro/meeting-server";
import { pageLocale } from "@/i18n/locale";
import { localizedPath } from "@/i18n/paths";
import { routing } from "@/i18n/routing";
import { EARLY_TAP_SCRIPT } from "@/lib/game/early-tap";
import { LOADER_INIT_SCRIPT } from "@/lib/game/loader";
import { SITE } from "@/lib/site";
import { THEME_INIT_SCRIPT } from "@/lib/theme";
import { fontVariables } from "../../fonts";
import "../../globals.css";

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: LayoutProps<"/[locale]">): Promise<Metadata> {
  const locale = await pageLocale(params);
  const t = await getTranslations({ locale, namespace: "meta" });
  return {
    metadataBase: new URL(SITE.url),
    title: { default: t("title"), template: t("titleTemplate") },
    description: t("description"),
    applicationName: SITE.name,
    authors: [{ name: SITE.author, url: SITE.github }],
    openGraph: { siteName: SITE.name, locale: t("ogLocale"), type: "website" },
  };
}

export const viewport: Viewport = {
  viewportFit: "cover",
  colorScheme: "dark light",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f0e1c3" },
    { media: "(prefers-color-scheme: dark)", color: "#14223a" },
  ],
};

/**
 * Le site : l'en-tête et la barre de commandes du jeu, la mer de circuits au pied des
 * pages. La Boussole a sa propre mise en page racine, dans le groupe (jeu).
 */
export default async function LocaleLayout({ children, params }: LayoutProps<"/[locale]">) {
  const locale = await pageLocale(params);
  const t = await getTranslations("nav");
  const th = await getTranslations("home");

  return (
    <html lang={locale} className={fontVariables} suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `${THEME_INIT_SCRIPT};${LOADER_INIT_SCRIPT};${EARLY_TAP_SCRIPT}`,
          }}
        />
      </head>
      <body>
        {/* Aucun composant client ne traduit : les textes et les liens localisés sont
            calculés côté serveur, rien de next-intl ne part dans le navigateur. */}
        <a className="saut" href="#contenu">
          {t("skip")}
        </a>
        <Sea />
        <SiteHeader />
        <main id="contenu" tabIndex={-1}>
          {children}
        </main>
        <SiteFooter />
        <Meeting />
        <Notice
          homeHref={localizedPath("/", locale)}
          contactHref={localizedPath("/contact", locale)}
          text={th("allSeen")}
          action={th("talk")}
        />
        <Controls
          screens={["/", "/projets", "/contact"].map((href) => localizedPath(href, locale))}
        />
      </body>
    </html>
  );
}
