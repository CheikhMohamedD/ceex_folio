import type { Outfit } from "@/content/craft-slugs";

/** L'image d'un métier : la vignette de la roue, puis le grand décor de sa fiche. */
export const craftThumb = (outfit: Outfit) => `/jeu/metiers/${outfit}-p.webp`;
export const craftScene = (outfit: Outfit) => `/jeu/metiers/${outfit}.webp`;

const OUTFITS: readonly Outfit[] = [
  "full",
  "motion",
  "graphic",
  "code",
  "devops",
  "mobile",
  "director",
];
export const CRAFT_IMAGES = OUTFITS.map(craftThumb);
