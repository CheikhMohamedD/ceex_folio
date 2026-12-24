/**
 * Les trois services ; leurs textes sont dans les messages (services.items.*), leur tenue et
 * leurs projets viennent du métier qui les rend (serviceCraft, crafts.ts).
 */
export const SERVICES = [
  { slug: "site-web" },
  { slug: "application-mobile" },
  { slug: "identite-visuelle" },
] as const;

export type ServiceSlug = (typeof SERVICES)[number]["slug"];

export function isServiceSlug(value: string): value is ServiceSlug {
  return SERVICES.some((service) => service.slug === value);
}

/** Les livrables et les étapes sont numérotés de 1 à 4 dans les messages. */
export const SERVICE_ITEMS = ["1", "2", "3", "4"] as const;
