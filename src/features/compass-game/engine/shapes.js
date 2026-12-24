/* Bulles déchirées façon affiche « voyage du héros » : un polygone irrégulier aux bords rugueux, en masque SVG */
const FORMES = {};
export function forme(graine) {
  if (FORMES[graine]) return FORMES[graine];
  let g = graine * 9301 + 49297;
  const rnd = () => (g = (g * 9301 + 49297) % 233280) / 233280;
  const k = 7 + Math.floor(rnd() * 3),
    a0 = rnd() * Math.PI,
    pts = [];
  for (let i = 0; i < k; i++) {
    const a = a0 + ((i + (rnd() - 0.5) * 0.45) / k) * Math.PI * 2,
      r = 45 + rnd() * 5;
    pts.push([50 + Math.cos(a) * r, 50 + Math.sin(a) * r]);
  }
  let d = "";
  pts.forEach((p, i) => {
    const q = pts[(i + 1) % k];
    for (let st = 0; st < 7; st++) {
      const t = st / 7,
        j = st ? (rnd() - 0.5) * 2.4 : 0;
      d +=
        (i || st ? "L" : "M") +
        (p[0] + (q[0] - p[0]) * t + j).toFixed(1) +
        " " +
        (p[1] + (q[1] - p[1]) * t + j).toFixed(1);
    }
  });
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100' preserveAspectRatio='none'><path d='${d}Z'/></svg>`;
  return (FORMES[graine] = `url("data:image/svg+xml,${encodeURIComponent(svg)}")`);
}
/* Feuille de papier aux bords déchirés (masque SVG étirable) */
export function papier(graine, L = 400, H = 600, amp = 4) {
  let g = graine * 9301 + 49297;
  const rnd = () => (g = (g * 9301 + 49297) % 233280) / 233280 - 0.5,
    p = [],
    pas = 11,
    m = amp;
  for (let x = m; x < L - m; x += pas) p.push([x, m + rnd() * amp]);
  for (let y = m; y < H - m; y += pas) p.push([L - m + rnd() * amp, y]);
  for (let x = L - m; x > m; x -= pas) p.push([x, H - m + rnd() * amp]);
  for (let y = H - m; y > m; y -= pas) p.push([m + rnd() * amp, y]);
  return `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 ${L} ${H}' preserveAspectRatio='none'><path d='M${p.map((q) => q[0].toFixed(1) + " " + q[1].toFixed(1)).join("L")}Z'/></svg>`)}")`;
}
