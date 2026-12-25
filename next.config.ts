import path from "node:path";
import type { NextConfig } from "next";
import createMDX from "@next/mdx";
import createNextIntlPlugin from "next-intl/plugin";
import { securityHeaders } from "./src/lib/security/headers";

const isDev = process.env.NODE_ENV === "development";
// Turnstile protège les formulaires dès que sa clé publique est définie à la construction.
const turnstile = Boolean(process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY);

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  reactStrictMode: true,
  poweredByHeader: false,
  // Seulement dans l'image de production (Dockerfile) : `next start` garde la sortie complète.
  output: process.env.NEXT_OUTPUT === "standalone" ? "standalone" : undefined,
  // Une seule page 404 pour les adresses inconnues : la mise en page racine dépend de la langue.
  experimental: { globalNotFound: true, agentUpgrade: "security" },
  // Le dépôt contient d'autres projets (motion/fekk) : la racine est fixée ici.
  outputFileTracingRoot: path.join(__dirname),
  turbopack: {
    root: path.join(__dirname),
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  // Images lues sur le disque par le serveur : à embarquer avec le site déployé.
  outputFileTracingIncludes: {
    "/[locale]/**/opengraph-image": ["./assets/partage/*", "./src/app/fonts/og/*"],
    "/coulisses/boussole/images/[...fichier]": ["./assets/boussole/**/*"],
  },
  async redirects() {
    return [
      // Seetalma s'appelle Seetkofii depuis décembre 2026.
      { source: "/projets/seetalma", destination: "/projets/seetkofii", permanent: true },
      { source: "/en/projets/seetalma", destination: "/en/projets/seetkofii", permanent: true },
    ];
  },
  async headers() {
    return [
      // Toutes les pages sauf /connexion, dont le formulaire part vers GitHub.
      {
        source: "/((?!connexion$|connexion/).*)",
        headers: securityHeaders({ isDev, turnstile }),
      },
      {
        source: "/connexion/:path*",
        headers: securityHeaders({ isDev, turnstile, githubSignIn: true }),
      },
    ];
  },
};

const withNextIntl = createNextIntlPlugin({
  requestConfig: "./src/i18n/request.ts",
  experimental: {
    createMessagesDeclaration: "./src/i18n/messages/fr.json",
  },
});

// Études de cas et articles en MDX, importés par les pages (src/content).
const withMDX = createMDX({});

export default withNextIntl(withMDX(nextConfig));
