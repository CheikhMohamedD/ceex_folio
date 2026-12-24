"use client";

import { useEffect } from "react";
import { Breakdown } from "@/components/game/breakdown";
import { BREAKDOWN } from "@/content/breakdown";
import { fontVariables } from "./fonts";
import "./globals.css";

/** Le dernier filet : la mise en page elle-même a cassé. En français, comme l'accueil. */
export default function GlobalError({ error, reset }: { error: Error; reset: () => void }) {
  useEffect(() => console.error(error), [error]);
  return (
    <html lang="fr" className={fontVariables}>
      <body>
        <title>Panne · CEEXFolio</title>
        <main id="contenu">
          <Breakdown copy={BREAKDOWN.fr} homeHref="/" onRetry={reset} />
        </main>
      </body>
    </html>
  );
}
