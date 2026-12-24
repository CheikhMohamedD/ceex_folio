/** Jour ou nuit : le choix du visiteur, sinon le réglage de son écran. */
export type Theme = "light" | "dark";

export const THEME_STORAGE_KEY = "ceex-theme";
export const THEME_EVENT = "ceex-theme-change";
const LIGHT_QUERY = "(prefers-color-scheme: light)";

function storedTheme(): Theme | null {
  try {
    const value = window.localStorage.getItem(THEME_STORAGE_KEY);
    return value === "light" || value === "dark" ? value : null;
  } catch {
    return null;
  }
}

/** Le thème affiché, posé par le script inline avant le premier affichage. */
export function currentTheme(): Theme {
  return document.documentElement.dataset.theme === "light" ? "light" : "dark";
}

function show(theme: Theme): void {
  document.documentElement.dataset.theme = theme;
  window.dispatchEvent(new Event(THEME_EVENT));
}

export function chooseTheme(theme: Theme): void {
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // Stockage indisponible (navigation privée) : le choix vaut pour la page en cours.
  }
  show(theme);
}

/** Prévient à chaque changement ; tant que rien n'est choisi, l'écran du visiteur décide. */
export function watchTheme(onChange: () => void): () => void {
  const query = window.matchMedia(LIGHT_QUERY);
  const follow = () => {
    if (!storedTheme()) show(query.matches ? "light" : "dark");
  };
  const fromOtherTab = (event: StorageEvent) => {
    if (event.key === THEME_STORAGE_KEY) {
      show(storedTheme() ?? (query.matches ? "light" : "dark"));
    }
  };
  window.addEventListener(THEME_EVENT, onChange);
  window.addEventListener("storage", fromOtherTab);
  query.addEventListener("change", follow);
  return () => {
    window.removeEventListener(THEME_EVENT, onChange);
    window.removeEventListener("storage", fromOtherTab);
    query.removeEventListener("change", follow);
  };
}

/**
 * Script inline exécuté avant le premier affichage : pose le thème sans flash. Il est
 * constant ; la CSP autorise les scripts inline (voir security/headers).
 */
export const THEME_INIT_SCRIPT = `(function(){var t;try{t=localStorage.getItem("${THEME_STORAGE_KEY}")}catch(e){}document.documentElement.dataset.theme=t==="light"||t==="dark"?t:matchMedia("${LIGHT_QUERY}").matches?"light":"dark"})()`;
