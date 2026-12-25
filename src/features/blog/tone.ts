import type { FolderTone } from "@/content/projects/registry";

const TONES: readonly FolderTone[] = ["sarcelle", "ocre", "bleu", "rouille", "or", "ardoise"];

/** La couleur de carton d'un article, d'après sa place dans le classeur. */
export const postTone = (index: number): FolderTone => TONES[index % TONES.length]!;
