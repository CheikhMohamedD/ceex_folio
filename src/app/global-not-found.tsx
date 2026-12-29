import type { Metadata } from "next";
import Link from "next/link";
import type { CSSProperties } from "react";
import { Icon } from "@/components/game/icon";
import { Scene } from "@/components/game/scene";
import { Logo } from "@/components/layout/logo";
import en from "@/i18n/messages/en.json";
import fr from "@/i18n/messages/fr.json";
import { THEME_INIT_SCRIPT } from "@/lib/theme";
import { fontVariables } from "./fonts";
import "./globals.css";

export const metadata: Metadata = {
  title: `${fr.notFound.title} · ${fr.meta.title}`,
};

/**
 * Adresse inconnue, dans n'importe quelle langue. Rendue hors des mises en page (la
 * racine dépend de la langue), donc en français avec sa traduction anglaise.
 */
export default function GlobalNotFound() {
  return (
    <html
      lang="fr"
      className={fontVariables}
      // Ni onglets ni barre de commandes ici : la scène va jusqu'en bas.
      style={{ "--cmd": "0px" } as CSSProperties}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body>
        <header className="menu">
          <Link href="/" className="marque" aria-label={fr.nav.home}>
            <Logo />
          </Link>
        </header>
        <main id="contenu">
          <Scene
            who="fog"
            speaker={fr.notFound.speaker}
            title={fr.notFound.heading}
            text={
              <>
                <p>{fr.notFound.text}</p>
                <p lang="en">
                  {en.notFound.heading} {en.notFound.text}
                </p>
              </>
            }
          >
            {/* Hors des mises en page, donc sans le Link localisé, qui lit la langue. */}
            <Link href="/" className="btn or">
              <Icon name="compass" />
              {fr.notFound.back}
            </Link>
            <Link href="/en" lang="en" className="btn">
              {en.notFound.back}
            </Link>
          </Scene>
        </main>
      </body>
    </html>
  );
}
