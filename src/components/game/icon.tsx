/**
 * Les icônes du jeu : la police Tabler des artefacts, réduite à ces noms par
 * scripts/subset-fonts.py (à relancer après un ajout).
 */
export const ICONS = [
  "brand-github",
  "brand-linkedin",
  "brand-whatsapp",
  "bulb",
  "chevron-left",
  "chevron-right",
  "compass",
  "device-mobile",
  "file-type-pdf",
  "folders",
  "hand-finger",
  "hand-move",
  "infinity",
  "mail",
  "message-bolt",
  "message-circle",
  "moon",
  "movie",
  "palette",
  "pencil",
  "stack-2",
  "sun",
  "swords",
  "volume",
  "volume-off",
  "wave-sine",
  "x",
] as const;

export type IconName = (typeof ICONS)[number];

export function Icon({ name }: { name: IconName }) {
  return <i className={`ti ti-${name}`} aria-hidden />;
}
