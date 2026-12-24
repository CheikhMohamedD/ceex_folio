/** La barre de commandes du bas : ce qui marche ici, maintenant. */
export type Command = { keys: string[]; label: string };

let current: Command[] | null = null;
const listeners = new Set<() => void>();

/** Un écran (combat, dossier) impose ses commandes ; null rend celles de la page. */
export function setCommands(commands: Command[] | null): void {
  current = commands;
  for (const listener of listeners) listener();
}

export const readCommands = () => current;

export function subscribeCommands(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
