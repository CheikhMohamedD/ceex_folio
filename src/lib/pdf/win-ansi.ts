/**
 * Les polices standard du PDF ne connaissent que l'encodage WinAnsi : les espaces fines
 * de la typographie française deviennent des espaces insécables (le « ? » ne part pas
 * seul à la ligne), les flèches des tirets, et tout autre caractère hors de cet encodage
 * disparaît plutôt que de s'afficher en charabia.
 */
export function toWinAnsi(text: string): string {
  return text
    .replace(/[   ]/g, " ")
    .replace(/[→⇒]/g, "->")
    .replace(/[←⇐]/g, "<-")
    .replace(/[^\n\x20-\x7e -ÿŒœŠšŸŽžƒˆ˜–—‘-‚“-„†-•…‰‹›€™]/g, "");
}
