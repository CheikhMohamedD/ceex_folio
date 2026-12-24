/**
 * Les icônes du jeu : la police Tabler des artefacts, réduite à ces noms par
 * scripts/subset-fonts.py (à relancer après un ajout).
 */
export const ICONS = [
  "brand-github",
  "brand-linkedin",
  "brand-whatsapp",
  "bulb",
  "check",
  "chevron-left",
  "chevron-right",
  "compass",
  "device-mobile",
  "engine",
  "file-type-pdf",
  "folders",
  "gauge",
  "hand-finger",
  "hand-move",
  "infinity",
  "mail",
  "message-bolt",
  "message-circle",
  "moon",
  "movie",
  "octagon",
  "palette",
  "pencil",
  "puzzle",
  "refresh",
  "rss",
  "stack-2",
  "sun",
  "swords",
  "typography",
  "volume",
  "volume-off",
  "wave-sine",
  "x",
] as const;

export type IconName = (typeof ICONS)[number];

export function Icon({ name }: { name: IconName }) {
  return <i className={`ti ti-${name}`} aria-hidden />;
}
