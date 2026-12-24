import type { Category } from "@/lib/design/categories";
import type { CraftSlug, ToolName } from "../craft-slugs";

/** Couleur du carton d'un dossier (classes t-* de jeu.css). */
export type FolderTone = "sarcelle" | "ocre" | "rouille" | "bleu" | "or" | "ardoise" | "creme";

/** Données des projets qui ne dépendent pas de la langue ; les textes sont dans les MDX. */
export type ProjectEntry = {
  slug: string;
  /** Numéro de fiche : « 01 », « 02 »… */
  number: string;
  category: Category;
  /** Métier principal : la tenue du combattant posté sur le dossier. */
  craft: CraftSlug;
  tone: FolderTone;
  tools: readonly ToolName[];
  /**
   * Les trois images du dossier, dans public/jeu/projets/. Les .svg sont des illustrations
   * du sujet, dessinées pour le site : à remplacer par de vraies captures (3 × 4) dès que
   * possible.
   */
  pictures: readonly [string, string, string];
  /** Projet encore en conception. */
  inProgress?: boolean;
};

const named = (...names: string[]): ToolName[] => names.map((name) => ({ name }));

export const PROJECTS = [
  {
    slug: "seetkofii",
    number: "01",
    category: "web",
    craft: "full-stack",
    tone: "sarcelle",
    tools: named("Next.js", "Prisma", "PostgreSQL"),
    pictures: ["carte.svg", "objet.svg", "detail.svg"],
  },
  {
    slug: "ttc-erp",
    number: "02",
    category: "web",
    craft: "full-stack",
    tone: "ocre",
    tools: named("Next.js", "TypeScript", "PostgreSQL"),
    pictures: ["stock.svg", "modules.svg", "caisse.svg"],
  },
  {
    slug: "ferme-jambar",
    number: "03",
    category: "mobile",
    craft: "mobile",
    tone: "rouille",
    tools: [...named("React Native", "Expo"), { key: "offline" }],
    pictures: ["oeufs.svg", "poule.svg", "courbe.svg"],
  },
  {
    slug: "application-fintech",
    number: "04",
    category: "mobile",
    craft: "mobile",
    tone: "bleu",
    tools: named("React Native", "Expo"),
    pictures: ["agences.svg", "reglages.svg", "globe.svg"],
  },
  {
    slug: "safar-2026",
    number: "05",
    category: "design",
    craft: "graphic-design",
    tone: "or",
    tools: [{ key: "posters" }, { key: "badges" }, { key: "dashboard" }],
    pictures: ["affiche.svg", "badge.svg", "programme.svg"],
  },
  {
    slug: "atelier",
    number: "06",
    category: "web",
    craft: "full-stack",
    tone: "ardoise",
    tools: [{ key: "visual" }, { key: "ai" }, { key: "web" }],
    pictures: ["cadre.svg", "arbre.svg", "code.svg"],
    inProgress: true,
  },
  {
    slug: "ceexfolio",
    number: "07",
    category: "motion",
    craft: "devops",
    tone: "creme",
    tools: named("Next.js", "GSAP", "Playwright", "CodeQL", "Trivy"),
    pictures: ["roue.webp", "combat.webp", "brief.webp"],
  },
] as const satisfies readonly ProjectEntry[];

export type ProjectSlug = (typeof PROJECTS)[number]["slug"];

export function isProjectSlug(value: string): value is ProjectSlug {
  return PROJECTS.some((project) => project.slug === value);
}
