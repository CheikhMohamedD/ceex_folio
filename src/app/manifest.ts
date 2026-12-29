import type { MetadataRoute } from "next";
import fr from "@/i18n/messages/fr.json";
import { LOGO } from "@/lib/design/logo";
import { SITE } from "@/lib/site";

/** Le site posé sur l'écran d'accueil d'un téléphone. Icônes : `node scripts/icones.mjs`. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: fr.meta.title,
    short_name: SITE.name,
    description: fr.meta.description,
    lang: "fr",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: LOGO.tile,
    theme_color: LOGO.tile,
    icons: [
      { src: "/icones/icone-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icones/icone-512.png", sizes: "512x512", type: "image/png" },
      {
        src: "/icones/icone-maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
