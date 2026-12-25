import localFont from "next/font/local";

// Polices servies par le site (Fontsource, licence SIL OFL) : aucun appel à Google,
// ni à la construction ni chez le visiteur. Sous-ensemble latin, qui couvre le français,
// allégé par scripts/subset-fonts.py : sans hinting, graisses 400 à 700 seulement.

/** Les titres, comme sur une affiche de jeu. */
export const anton = localFont({
  src: "./fonts/anton.woff2",
  weight: "400",
  variable: "--font-anton",
  display: "swap",
});

/** Tout ce qui se lit. */
export const archivo = localFont({
  src: "./fonts/archivo.woff2",
  weight: "400 700",
  variable: "--font-archivo",
  display: "swap",
});

/** Les étiquettes, les compteurs et les touches du clavier. */
export const plexMono = localFont({
  src: [
    { path: "./fonts/ibm-plex-mono.woff2", weight: "500" },
    { path: "./fonts/ibm-plex-mono-600.woff2", weight: "600" },
  ],
  variable: "--font-plex-mono",
  display: "swap",
  preload: false,
});

export const fontVariables = [anton, archivo, plexMono].map((font) => font.variable).join(" ");
