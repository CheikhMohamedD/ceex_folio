import type { RestoreResult } from "../actions";
import type { CompassStore } from "../store";

/** Ce que le site prête au jeu, en plus de sa mémoire. */
export type GameActions = {
  /** Remplace la partie par le contenu d'une sauvegarde. */
  restore: (file: File) => Promise<RestoreResult>;
};

/** Branche le jeu sur le balisage de markup.ts, déjà dans la page. À n'appeler qu'une fois. */
export function startGame(store: CompassStore, actions: GameActions): void;
