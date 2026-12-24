import type { Outcome } from "./gesture";

/** Le cadran de la roue : `position` compte des crans, un par métier, sans fin. */
const wrap = (value: number, count: number) => ((value % count) + count) % count;

/** Écart, en crans, entre un métier et la position du cadran, par le chemin le plus court. */
export function distanceFrom(index: number, position: number, count: number): number {
  return wrap(index - position + count / 2, count) - count / 2;
}

/** Le métier enclenché à cette position. */
export function notchOf(position: number, count: number): number {
  return wrap(Math.round(position), count);
}

/**
 * Où s'arrête la roue quand le doigt se lève : l'élan compte, deux crans et demi au plus,
 * et un coup sec avance toujours d'au moins un cran.
 */
export function nearestNotch(
  position: number,
  from: number,
  outcome: Outcome,
  speed: number,
): number {
  const start = Math.round(from);
  const landing = Math.round(position - Math.max(-2.4, Math.min(2.4, speed * 1.5)));
  return landing === start && outcome ? start + outcome : landing;
}
