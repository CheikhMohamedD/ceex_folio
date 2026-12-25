/** La barre de commandes se relit quand l'écran change sous elle. */
const EVENT = "coulisses-commandes";

export const notifyCommands = () => window.dispatchEvent(new Event(EVENT));

export function onCommands(listener: () => void): () => void {
  window.addEventListener(EVENT, listener);
  return () => window.removeEventListener(EVENT, listener);
}
