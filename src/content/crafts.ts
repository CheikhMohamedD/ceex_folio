import {
  Clapperboard,
  Compass,
  Infinity as Loop,
  Layers,
  Palette,
  Smartphone,
  Waves,
  type LucideIcon,
} from "lucide-react";
import type { ProjectType } from "@/features/contact/fields";
import type { CraftSlug, Outfit, ToolName } from "./craft-slugs";
import type { ProjectSlug } from "./projects/registry";
import type { ServiceSlug } from "./services";

export type CraftEntry = {
  slug: CraftSlug;
  outfit: Outfit;
  icon: LucideIcon;
  /** Pose de la planche montrée au repos (voir components/game/fighter.tsx). */
  pose: number;
  tools: readonly ToolName[];
  projects: readonly ProjectSlug[];
  service?: ServiceSlug;
  /** Réponse proposée à la première question du parcours guidé. */
  projectType: ProjectType;
};

const named = (...names: string[]): ToolName[] => names.map((name) => ({ name }));

/** Les sept métiers de la roue, dans l'ordre ; leurs textes sont dans crafts.items.*. */
export const CRAFTS = [
  {
    slug: "full-stack",
    outfit: "full",
    icon: Layers,
    pose: 0,
    tools: named("Next.js", "React", "TypeScript", "PostgreSQL", "Prisma"),
    projects: ["seetkofii", "ttc-erp", "atelier", "ceexfolio"],
    service: "site-web",
    projectType: "site",
  },
  {
    slug: "motion-design",
    outfit: "motion",
    icon: Clapperboard,
    pose: 1,
    tools: [...named("GSAP", "ScrollTrigger", "DrawSVG"), { key: "video" }],
    projects: ["ceexfolio"],
    projectType: "motion",
  },
  {
    slug: "graphic-design",
    outfit: "graphic",
    icon: Palette,
    pose: 0,
    tools: [
      { name: "Logo" },
      { key: "colors" },
      { key: "posters" },
      { key: "badges" },
      { name: "Figma" },
    ],
    projects: ["safar-2026", "ceexfolio"],
    service: "identite-visuelle",
    projectType: "identity",
  },
  {
    slug: "creative-coding",
    outfit: "code",
    icon: Waves,
    pose: 4,
    tools: named("Three.js", "Canvas", "SVG", "GSAP"),
    projects: ["ceexfolio"],
    projectType: "interactive",
  },
  {
    slug: "devops",
    outfit: "devops",
    icon: Loop,
    pose: 3,
    tools: named("GitHub Actions", "Playwright", "CodeQL", "Trivy", "Lighthouse CI"),
    projects: ["ceexfolio"],
    projectType: "devops",
  },
  {
    slug: "mobile",
    outfit: "mobile",
    icon: Smartphone,
    pose: 2,
    tools: [...named("React Native", "Expo", "NativeWind"), { key: "offline" }],
    projects: ["ferme-jambar", "application-fintech"],
    service: "application-mobile",
    projectType: "mobile",
  },
  {
    slug: "creative-director",
    outfit: "director",
    icon: Compass,
    pose: 5,
    tools: [
      { key: "direction" },
      { name: "Design system" },
      { key: "framing" },
      { key: "mockups" },
    ],
    projects: ["safar-2026", "ceexfolio", "seetkofii"],
    projectType: "advice",
  },
] as const satisfies readonly CraftEntry[];

export function craftOf(slug: CraftSlug): CraftEntry {
  return CRAFTS.find((craft) => craft.slug === slug)!;
}

/** Les métiers d'un projet : le principal d'abord, puis les autres dans l'ordre de la roue. */
export function craftsOf(project: { slug: string; craft: CraftSlug }): CraftEntry[] {
  const others = CRAFTS.filter(
    (craft) =>
      craft.slug !== project.craft && (craft.projects as readonly string[]).includes(project.slug),
  );
  return [craftOf(project.craft), ...others];
}
