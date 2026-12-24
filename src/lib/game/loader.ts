/** Clé de session : la course du chargement ne se joue qu'une fois par visite. */
export const LOADER_KEY = "ceex-charge";
/** Clé durable : Cheikh s'est déjà présenté. */
export const KNOWN_KEY = "connu";
export const VISITOR_NAME_KEY = "nom";

/**
 * Script inline, avant le premier affichage : à la première visite de l'accueil, le
 * chargement couvre la page. Sans JavaScript, ou avec « réduire les animations », le
 * contenu est là tout de suite.
 */
export const LOADER_INIT_SCRIPT = `(function(){try{if(/^\\/(en\\/?|fr\\/?)?$/.test(location.pathname)&&!sessionStorage.getItem("${LOADER_KEY}")&&!matchMedia("(prefers-reduced-motion: reduce)").matches)document.documentElement.dataset.charge=""}catch(e){}})()`;

/** Un pas de la course : elle suit le vrai chargement, sans jamais le devancer. */
export function advance(
  value: number,
  target: number,
  seconds: number,
  { hurry }: { hurry: boolean },
): number {
  const speed = hurry ? 150 : 44;
  return Math.min(target, value + (speed + value * 0.3) * seconds);
}
