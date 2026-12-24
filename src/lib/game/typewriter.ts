import { reducedMotion } from "./environment";
import { play } from "./sound";

/** Pause après un signe, en millisecondes : la voix respire. */
export function pauseAfter(character: string): number {
  if (/[.!?…]/.test(character)) return 190;
  if (/[,:]/.test(character)) return 90;
  return 24;
}

/**
 * Une boîte de dialogue de jeu : le texte s'écrit, chaque syllabe fait un bruit de voix.
 * Le texte entier garde sa place dès le début (la fin est invisible), rien ne bouge
 * autour. Rend une fonction qui l'écrit d'un coup.
 */
export function typeOut(
  element: HTMLElement,
  text: string,
  { pitch = 1, onDone }: { pitch?: number; onDone?: () => void } = {},
): () => void {
  let index = 0;
  let timer = 0;
  let finished = false;
  const finish = () => {
    window.clearTimeout(timer);
    if (finished) return;
    finished = true;
    element.textContent = text;
    onDone?.();
  };
  if (reducedMotion()) {
    finish();
    return finish;
  }
  const written = document.createElement("span");
  const rest = document.createElement("span");
  rest.className = "reste";
  element.replaceChildren(written, rest);
  const next = () => {
    if (finished) return;
    index += 1;
    written.textContent = text.slice(0, index);
    rest.textContent = text.slice(index);
    const character = text[index - 1] ?? "";
    if (index % 3 === 1 && /\p{L}/u.test(character)) play("bip", { pitch });
    if (index >= text.length) finish();
    else timer = window.setTimeout(next, pauseAfter(character));
  };
  next();
  return finish;
}
