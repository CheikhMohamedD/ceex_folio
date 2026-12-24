import { seeded } from "./circuits";

/** Papier déchiré : un octogone irrégulier par graine, en masque SVG. */
export function tornOctagon(seed: number): string {
  const random = seeded(seed * 97 + 13);
  const points: string[] = [];
  for (let side = 0; side < 8; side++) {
    const a = Math.PI / 8 + (side * Math.PI) / 4;
    const b = a + Math.PI / 4;
    for (let k = 0; k < 9; k++) {
      const t = k / 9;
      const x = Math.cos(a) * (1 - t) + Math.cos(b) * t;
      const y = Math.sin(a) * (1 - t) + Math.sin(b) * t;
      const radius = 49 - random() * 3.2;
      points.push(`${(50 + x * radius).toFixed(1)} ${(50 + y * radius).toFixed(1)}`);
    }
  }
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100' preserveAspectRatio='none'><path d='M${points.join("L")}Z'/></svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}
