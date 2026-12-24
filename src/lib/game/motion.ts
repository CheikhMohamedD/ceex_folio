import type { gsap } from "gsap";
import { reducedMotion } from "./environment";

type Gsap = typeof gsap;
let loaded: Gsap | null = null;

/** Charge GSAP après l'affichage ; il reste hors du JavaScript initial. */
export async function loadMotion(): Promise<Gsap> {
  loaded ??= (await import("gsap")).gsap;
  return loaded;
}

/**
 * GSAP s'il est chargé et si le visiteur accepte le mouvement, sinon null : chaque écran
 * part de son état final, l'animation n'est qu'un plus.
 */
export const motion = (): Gsap | null => (loaded && !reducedMotion() ? loaded : null);
