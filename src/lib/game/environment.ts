/** Ce que l'écran et le visiteur permettent, relu à chaque appel. */
export const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
/** Sous 900 px, la roue devient un cadran et tout se joue au pouce (jeu.css). */
export const isPhone = () => window.innerWidth <= 900;
export const coarsePointer = () => window.matchMedia("(pointer: coarse)").matches;
