import { LOGO } from "@/lib/design/logo";

/** Le logo, sans nom à lui : c'est le lien qui l'entoure qui se nomme. */
export function Logo() {
  return (
    <svg className="logo" viewBox={`0 0 ${LOGO.size} ${LOGO.size}`} aria-hidden>
      <rect width={LOGO.size} height={LOGO.size} rx={LOGO.radius} fill={LOGO.tile} />
      <path fill={LOGO.cream} d={LOGO.ceex} />
      <path fill={LOGO.gold} d={LOGO.folio} />
    </svg>
  );
}
