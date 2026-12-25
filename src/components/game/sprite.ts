import type { CSSProperties } from "react";
import type { Outfit } from "@/content/craft-slugs";

/** Les poses d'une planche de tenue (3 × 2) et de celle de l'explorateur (4 × 4). */
export const POSE = { guard: 0, rush: 1, jab: 2, signature: 3, charge: 4, victory: 5 } as const;
export const EXPLORER_POSE = {
  guard: 0,
  rush: 1,
  jab: 2,
  upper: 3,
  heel: 4,
  palm: 5,
  listen: 6,
  victory: 9,
  charge: 10,
  hello: 11,
  block: 12,
  talk: 13,
  folded: 14,
  show: 15,
} as const;

type SpriteStyle = CSSProperties & Record<"--px" | "--py", number>;

export const outfitUrl = (outfit: Outfit) => `/jeu/tenues/${outfit}.webp`;
export const EXPLORER_URL = "/jeu/tenues/explo.webp";
/** Le flou et ses six poses. */
export const FOG_URL = "/jeu/flou.webp";
/** Cheikh touché, dans chaque tenue. */
export const HIT_URL = "/jeu/tenues/touche.webp";

/** Style d'une pose : la planche en fond, --px et --py choisissent la case (classe .ch.tn). */
export function sprite(outfit: Outfit, pose: number): SpriteStyle {
  return {
    backgroundImage: `url(${outfitUrl(outfit)})`,
    "--px": pose % 3,
    "--py": Math.floor(pose / 3),
  };
}

/** Les poses qu'on montre seules (public/jeu/poses) ; un test vérifie que chaque image existe. */
export const stillUrl = (who: Outfit | "explo", pose: number) => `/jeu/poses/${who}-${pose}.webp`;

/**
 * Une seule pose, dans son propre fichier d'environ 30 Ko (classe .ch.une). La roue, le
 * classeur, la rencontre et le choix du projet n'ont pas à charger des planches de 200 Ko.
 */
export function still(who: Outfit | "explo", pose: number): CSSProperties {
  return { backgroundImage: `url(${stillUrl(who, pose)})` };
}

/** Cheikh l'explorateur, bonnet et sac à dos (classe .ch seule). */
export function explorer(pose: number): SpriteStyle {
  return {
    backgroundImage: `url(${EXPLORER_URL})`,
    "--px": pose % 4,
    "--py": Math.floor(pose / 4),
  };
}

/** La même chose sur un élément déjà affiché, pour les poses qui changent en plein coup. */
export function dress(element: HTMLElement, style: SpriteStyle): void {
  element.style.backgroundImage = String(style.backgroundImage);
  element.style.setProperty("--px", String(style["--px"]));
  element.style.setProperty("--py", String(style["--py"]));
}
