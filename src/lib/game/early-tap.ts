/**
 * Sur un téléphone lent, on touche souvent une réponse avant que le jeu ait fini de se
 * charger. Le script de démarrage retient ce premier choix (`data-early`), et l'écran le
 * joue dès qu'il est prêt : aucun geste n'est perdu.
 */
declare global {
  interface Window {
    /** Le dernier choix touché avant l'heure ; `null` une fois le jeu prêt. */
    ceexTap?: string | null;
  }
}

export const EARLY_TAP_SCRIPT = `document.addEventListener("click",function(e){if(window.ceexTap===null)return;var b=e.target.closest&&e.target.closest("[data-early]");if(b)window.ceexTap=b.dataset.early},true)`;

/** Le choix touché trop tôt, une seule fois. À partir d'ici, l'écran répond lui-même. */
export function takeEarlyTap(): string | null {
  const tap = window.ceexTap ?? null;
  window.ceexTap = null;
  return tap;
}
