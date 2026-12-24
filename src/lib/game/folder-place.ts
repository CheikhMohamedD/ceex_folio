/**
 * Entre le classeur et un dossier ouvert, deux adresses : on retient d'où le dossier a été
 * soulevé, pour l'ouvrir depuis sa place, et on sait qu'on revient, pour ne rien rejouer.
 */
let lifted: { slug: string; top: number } | null = null;
let closed: string | null = null;

export function liftFolder(slug: string, top: number): void {
  lifted = { slug, top };
}

/** Hauteur à l'écran d'où part le dossier, ou null si on arrive par un lien direct. */
export function takeLifted(): number | null {
  const top = lifted?.top ?? null;
  lifted = null;
  return top;
}

export function closeFolder(slug: string): void {
  closed = slug;
}

/** Le dossier qu'on vient de refermer : le classeur lui rend le focus, sans se rejouer. */
export function takeClosed(): string | null {
  const slug = closed;
  closed = null;
  return slug;
}

export const isReturning = () => closed !== null;
