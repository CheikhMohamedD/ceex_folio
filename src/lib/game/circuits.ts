/**
 * La houle de circuits : un seul vocabulaire (trace à 45°, pastille, anneau, via, puce)
 * dessiné par le code. Il sert de décor aux pages publiques et de carte à La Boussole.
 * La géométrie est pure et testée ; les fonctions de dessin reçoivent leur contexte.
 */
export type Point = [number, number];
type Ctx = CanvasRenderingContext2D;

export const COLORS = {
  nuit: "#14223a",
  nuit2: "#0c1628",
  corps: "#18395a",
  lame: "#1f5a6b",
  ecume: "#7fa9b4",
  creme: "#efe3cb",
  or: "#eab04c",
  dort: "#4d7191",
} as const;

/** Hasard rejouable : la même graine dessine toujours la même vague. */
export function seeded(seed: number): () => number {
  let g = seed;
  return () => (g = (g * 9301 + 49297) % 233280) / 233280;
}

type Segment = { ux: number; uy: number; x: number; y: number; X: number; Y: number };

/**
 * Décale une ligne brisée de `d`, à droite du sens de parcours, en gardant l'écart
 * constant dans les coudes. Un segment trop court pour le rayon disparaît.
 */
export function offset(points: readonly Point[], d: number): Point[] {
  const segments: Segment[] = [];
  for (let i = 0; i < points.length - 1; i++) {
    const [x, y] = points[i]!;
    const [X, Y] = points[i + 1]!;
    const length = Math.hypot(X - x, Y - y);
    if (length < 0.01) continue;
    const ux = (X - x) / length;
    const uy = (Y - y) / length;
    segments.push({ ux, uy, x: x - uy * d, y: y + ux * d, X: X - uy * d, Y: Y + ux * d });
  }
  if (segments.length === 0) return [...points];

  for (let round = 0; round < 40; round++) {
    const corners: Point[] = [[segments[0]!.x, segments[0]!.y]];
    for (let i = 0; i < segments.length - 1; i++) {
      const a = segments[i]!;
      const b = segments[i + 1]!;
      const det = a.ux * b.uy - a.uy * b.ux;
      if (Math.abs(det) < 1e-6) {
        corners.push([b.x, a.uy ? b.y : a.y]);
        continue;
      }
      const t = ((b.x - a.x) * b.uy - (b.y - a.y) * b.ux) / det;
      corners.push([a.x + a.ux * t, a.y + a.uy * t]);
    }
    const last = segments[segments.length - 1]!;
    corners.push([last.X, last.Y]);

    let worst = -1;
    let value = -0.01;
    for (let i = 1; i < segments.length - 1; i++) {
      const s = segments[i]!;
      const from = corners[i]!;
      const to = corners[i + 1]!;
      const along = (to[0] - from[0]) * s.ux + (to[1] - from[1]) * s.uy;
      if (along < value) {
        value = along;
        worst = i;
      }
    }
    if (worst < 0) return corners;

    segments.splice(worst, 1);
    for (let i = 0; i < segments.length - 1; i++) {
      const a = segments[i]!;
      const b = segments[i + 1]!;
      const parallel = Math.abs(a.ux * b.uy - a.uy * b.ux) < 1e-6;
      if (parallel && a.ux * b.ux + a.uy * b.uy > 0) {
        a.X = b.X;
        a.Y = b.Y;
        segments.splice(i + 1, 1);
        i--;
      }
    }
  }
  return [...points];
}

export function lengthOf(points: readonly Point[]): number {
  let total = 0;
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1]!;
    const b = points[i]!;
    total += Math.hypot(b[0] - a[0], b[1] - a[1]);
  }
  return total;
}

/** Morceau d'une ligne brisée entre deux abscisses. */
export function slice(points: readonly Point[], from: number, to: number): Point[] {
  const out: Point[] = [];
  let start = 0;
  for (let i = 1; i < points.length; i++) {
    const [x, y] = points[i - 1]!;
    const [X, Y] = points[i]!;
    const length = Math.hypot(X - x, Y - y) || 1e-6;
    const end = start + length;
    if (end >= from && start <= to) {
      const t0 = Math.max(0, (from - start) / length);
      const t1 = Math.min(1, (to - start) / length);
      if (out.length === 0) out.push([x + (X - x) * t0, y + (Y - y) * t0]);
      out.push([x + (X - x) * t1, y + (Y - y) * t1]);
    }
    start = end;
    if (start > to) break;
  }
  return out;
}

export function pointAt(points: readonly Point[], at: number): Point {
  const cut = slice(points, 0, at);
  return cut[cut.length - 1] ?? points[0]!;
}

/* ── Le vocabulaire ─────────────────────────────────────────────────────────── */

export function stroke(c: Ctx, points: readonly Point[], color: string, width: number): void {
  if (points.length < 2) return;
  c.beginPath();
  points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.strokeStyle = color;
  c.lineWidth = width;
  c.lineJoin = "round";
  c.lineCap = "round";
  c.stroke();
}

export function dot(
  c: Ctx,
  [x, y]: Point,
  radius: number,
  fill: string,
  border?: string,
  width = 1.8,
): void {
  c.beginPath();
  c.arc(x, y, radius, 0, 7);
  c.fillStyle = fill;
  c.fill();
  if (!border) return;
  c.strokeStyle = border;
  c.lineWidth = width;
  c.stroke();
}

export function ring(c: Ctx, at: Point, radius: number, color: string, ground: string): void {
  dot(c, at, radius, ground, color, 2);
  dot(c, at, radius * 0.42, color);
}

export function vias(
  c: Ctx,
  x: number,
  y: number,
  count: number,
  dx: number,
  dy: number,
  radius: number,
  color: string,
): void {
  for (let i = 0; i < count; i++) dot(c, [x + dx * i, y + dy * i], radius, color);
}

export function shape(c: Ctx, points: readonly Point[], color: string): void {
  c.beginPath();
  points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.closePath();
  c.fillStyle = color;
  c.fill();
}

export function chip(
  c: Ctx,
  x: number,
  y: number,
  columns: number,
  rows: number,
  step: number,
  colors: readonly string[],
  seed: number,
): void {
  const random = seeded(seed);
  for (let i = 0; i < columns; i++) {
    for (let j = 0; j < rows; j++) {
      if (random() <= 0.16) continue;
      const color = colors[Math.floor(random() * colors.length)] ?? COLORS.creme;
      dot(c, [x + i * step, y + j * step], step * 0.3, color);
    }
  }
}

/** Met la toile à la taille voulue, nette sur les écrans denses, et l'efface. */
export function canvas(element: HTMLCanvasElement, width: number, height: number): Ctx {
  const density = Math.min(2, window.devicePixelRatio || 1);
  const W = Math.round(width * density);
  const H = Math.round(height * density);
  if (element.width !== W || element.height !== H) {
    element.width = W;
    element.height = H;
    element.style.width = `${width}px`;
    element.style.height = `${height}px`;
  }
  const c = element.getContext("2d")!;
  c.setTransform(density, 0, 0, density, 0, 0);
  c.clearRect(0, 0, width, height);
  return c;
}

/** Crête d'une lame : paliers et rampes à 45°, jamais deux fois la même. */
export function crest(width: number, y: number, amp: number, step: number, seed: number): Point[] {
  const random = seeded(seed);
  const points: Point[] = [[-60, y]];
  let x = -60 + step * random() * 0.5;
  let low = y;
  let high = false;
  while (x < width + 60) {
    points.push([x, low]);
    const rise = amp * (0.45 + random() * 0.55);
    const next = high ? y + amp * 0.12 * (random() - 0.5) : y - rise;
    points.push([(x += Math.abs(next - low)), next]);
    low = next;
    high = !high;
    x += step * (high ? 0.3 + random() * 0.5 : 0.5 + random() * 0.9);
  }
  points.push([width + 60, low]);
  return points;
}

/** Couleurs d'une lame de fond. */
export type SeaColors = {
  ground: string;
  border: string;
  trace: string;
  node: string;
  chips: readonly string[];
  pill: string;
};

export type WaveOptions = SeaColors & {
  seed: number;
  /** Hauteur de la crête, puis amplitude et pas de ses paliers. */
  y: number;
  amp: number;
  step: number;
  /** Nombre de traces sous la crête et leur écart. */
  traces: number;
  gap: number;
  lineWidth?: number;
};

/**
 * Une lame de fond : silhouette pleine, traces parallèles à la crête, coupées en tronçons
 * terminés par une pastille.
 */
export function wave(element: HTMLCanvasElement, w: number, h: number, o: WaveOptions): void {
  const c = canvas(element, w, h);
  const random = seeded(o.seed + 11);
  const top = crest(w, o.y, o.amp, o.step, o.seed);
  const width = o.lineWidth ?? 2;
  shape(c, [...top, [w + 60, h + 10], [-60, h + 10]], o.ground);
  if (o.border) stroke(c, top, o.border, 2.4);

  for (let i = 0; i < o.traces; i++) {
    const line = offset(top, 11 + i * o.gap);
    const length = lengthOf(line);
    let s = random() * 160 * (i ? 1 : 0);
    while (s < length) {
      const end = Math.min(length, s + 110 + random() * 420);
      const cut = slice(line, s, end);
      stroke(c, cut, o.trace, width);
      if (cut[0]) dot(c, cut[0], 3.1, o.ground, o.trace, 1.7);
      const tail = cut[cut.length - 1];
      if (tail) {
        if (random() > 0.55) {
          const t = 12 + random() * 20;
          const branch: Point[] = [
            tail,
            [tail[0] + t, tail[1] + t],
            [tail[0] + t, tail[1] + t + 8 + random() * 18],
          ];
          stroke(c, branch, o.trace, width);
          dot(c, branch[2]!, 3.4, o.node, o.trace, 1.7);
        } else dot(c, tail, 3.4, o.node, o.trace, 1.7);
      }
      s = end + 26 + random() * 150 * (i / o.traces + 0.4);
    }
  }

  const floor = o.y + 20 + o.traces * o.gap;
  for (let x = 40 + random() * 80; x < w; x += 150 + random() * 260) {
    const y = floor + random() * Math.max(10, h - floor - 40);
    const kind = random();
    if (kind < 0.4) vias(c, x, y, 4 + Math.floor(random() * 6), 8, 0, 1.5, o.trace);
    else if (kind < 0.62) chip(c, x, y, 5, 5, 8, o.chips, Math.floor(x));
    else if (kind < 0.8) ring(c, [x, y], 7, o.trace, o.ground);
    else {
      for (const dy of [0, 13]) {
        stroke(
          c,
          [
            [x, y + dy],
            [x + 34, y + dy],
          ],
          o.pill,
          7,
        );
      }
    }
  }
}
