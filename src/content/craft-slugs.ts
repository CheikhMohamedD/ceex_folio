/** Les sept métiers, dans l'ordre de la roue ; ce sont aussi leurs adresses. */
export const CRAFT_SLUGS = [
  "full-stack",
  "motion-design",
  "graphic-design",
  "creative-coding",
  "devops",
  "mobile",
  "creative-director",
] as const;
export type CraftSlug = (typeof CRAFT_SLUGS)[number];

export const isCraftSlug = (value: string): value is CraftSlug =>
  (CRAFT_SLUGS as readonly string[]).includes(value);

/** Une tenue : le nom de sa planche de six poses, dans public/jeu/tenues/. */
export type Outfit = "full" | "motion" | "graphic" | "code" | "devops" | "mobile" | "director";

/** Un outil : un nom propre, ou la clé d'un libellé traduit (crafts.tool.*). */
export type ToolName = { name: string } | { key: ToolKey };
export type ToolKey =
  | "video"
  | "colors"
  | "posters"
  | "badges"
  | "offline"
  | "direction"
  | "framing"
  | "mockups"
  | "dashboard"
  | "visual"
  | "ai"
  | "web";
