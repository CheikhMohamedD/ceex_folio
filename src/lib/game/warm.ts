const known = new Map<string, Promise<boolean>>();

/** Télécharge une image avant de la montrer. Vrai si elle est là ; un échec ne bloque personne. */
export function warm(url: string): Promise<boolean> {
  let ready = known.get(url);
  if (!ready) {
    ready = new Promise((resolve) => {
      const file = new Image();
      file.onload = () => resolve(true);
      file.onerror = () => {
        // Réseau coupé : on pourra la redemander.
        known.delete(url);
        resolve(false);
      };
      file.src = url;
    });
    known.set(url, ready);
  }
  return ready;
}

/** L'une après l'autre : le reste de la page garde la priorité sur un réseau lent. */
export async function warmInTurn(urls: readonly string[]): Promise<void> {
  for (const url of urls) await warm(url);
}

/** Le visiteur a demandé d'économiser ses données : rien ne part d'avance. */
export function savesData(): boolean {
  const { connection } = navigator as Navigator & { connection?: { saveData?: boolean } };
  return Boolean(connection?.saveData);
}
