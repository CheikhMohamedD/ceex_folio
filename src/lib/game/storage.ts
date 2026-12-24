/** Mémoire du navigateur, préfixée. Bloquée (navigation privée), le jeu marche sans elle. */
const PREFIX = "ceex-";

export function read<T>(key: string, fallback: T): T {
  try {
    return (
      (JSON.parse(window.localStorage.getItem(PREFIX + key) ?? "null") as T | null) ?? fallback
    );
  } catch {
    return fallback;
  }
}

export function write(key: string, value: unknown): void {
  try {
    window.localStorage.setItem(PREFIX + key, JSON.stringify(value));
  } catch {
    // Stockage indisponible : la valeur ne vaut que pour la page en cours.
  }
}
