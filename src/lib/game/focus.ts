export type Box = { left: number; top: number; width: number; height: number };

/**
 * L'élément le plus proche dans une direction : les flèches du clavier vont là où l'œil
 * attend. Un écart de côté coûte deux fois plus qu'une avance dans la bonne direction.
 */
export function nearest(from: Box, boxes: readonly Box[], dx: number, dy: number): number {
  const ax = from.left + from.width / 2;
  const ay = from.top + from.height / 2;
  let found = -1;
  let best = Infinity;
  boxes.forEach((box, index) => {
    const x = box.left + box.width / 2 - ax;
    const y = box.top + box.height / 2 - ay;
    const ahead = x * dx + y * dy;
    if (ahead <= 6) return;
    const aside = Math.abs(x * dy) + Math.abs(y * dx);
    const score = ahead + aside * 2.1;
    if (score < best) {
      best = score;
      found = index;
    }
  });
  return found;
}
