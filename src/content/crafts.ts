import type { IconName } from "@/components/game/icon";
import type { ProjectType } from "@/features/contact/fields";
import type { CraftSlug, Outfit, ToolName } from "./craft-slugs";
import type { ProjectSlug } from "./projects/registry";
import type { ServiceSlug } from "./services";

export type CraftEntry = {
  slug: CraftSlug;
  outfit: Outfit;
  icon: IconName;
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
    icon: "stack-2",
    pose: 0,
    tools: named("Next.js", "React", "TypeScript", "PostgreSQL", "Prisma"),
    projects: ["seetkofii", "ttc-erp", "atelier", "ceexfolio"],
    service: "site-web",
    projectType: "site",
  },
  {
    slug: "motion-design",
    outfit: "motion",
    icon: "movie",
    pose: 1,
    tools: [...named("GSAP", "ScrollTrigger", "DrawSVG"), { key: "video" }],
    projects: ["ceexfolio"],
    projectType: "motion",
  },
  {
    slug: "graphic-design",
    outfit: "graphic",
    icon: "palette",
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
    icon: "wave-sine",
    pose: 4,
    tools: named("Three.js", "Canvas", "SVG", "GSAP"),
    projects: ["ceexfolio"],
    projectType: "interactive",
  },
  {
    slug: "devops",
    outfit: "devops",
    icon: "infinity",
    pose: 3,
    tools: named("GitHub Actions", "Playwright", "CodeQL", "Trivy", "Lighthouse CI"),
    projects: ["ceexfolio"],
    projectType: "devops",
  },
  {
    slug: "mobile",
    outfit: "mobile",
    icon: "device-mobile",
    pose: 2,
    tools: [...named("React Native", "Expo", "NativeWind"), { key: "offline" }],
    projects: ["ferme-jambar", "application-fintech"],
    service: "application-mobile",
    projectType: "mobile",
  },
  {
    slug: "creative-director",
    outfit: "director",
    icon: "bulb",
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

/** Le métier qui rend un service : sa tenue, ses projets, sa première réponse au combat. */
export function serviceCraft(slug: ServiceSlug): CraftEntry {
  const crafts: readonly CraftEntry[] = CRAFTS;
  return crafts.find((craft) => craft.service === slug)!;
}

/** Les métiers d'un projet : le principal d'abord, puis les autres dans l'ordre de la roue. */
export function craftsOf(project: { slug: string; craft: CraftSlug }): CraftEntry[] {
  const others = CRAFTS.filter(
    (craft) =>
      craft.slug !== project.craft && (craft.projects as readonly string[]).includes(project.slug),
  );
  return [craftOf(project.craft), ...others];
}
