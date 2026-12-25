/**
 * Précision d'une réponse du parcours guidé : 0 trop vague (le flou riposte), 1 nette
 * (le coup porte), 2 précise (coup critique). La mesure reste simple et visible du
 * visiteur : une longueur, quelques mots, un chiffre ou un nom propre.
 */
export type Precision = 0 | 1 | 2;

/** Les réponses creuses, même assez longues : « je ne sais pas », « un truc », « test »… */
const HOLLOW =
  /^(je (ne )?sais pas( trop)?|aucune idée|rien|tout( le monde)?|n[’']importe( qui| quoi)?|un (bon |beau )?(site|truc|projet|outil)( web)?|une? (bonne |belle )?app(li(cation)?)?|i don[’']?t know|no idea|nothing|everyone|anyone|whatever|an? (good |nice )?(website|site|thing|project|tool|app)|test+|ok|oui|non|yes|no|bof|[\W\d_]+)[.!?…]*$/i;

export function precisionOf(answer: string, least: number, short = false): Precision {
  const text = answer.trim();
  const words = text.split(/\s+/).filter((word) => word.length > 1).length;
  const repeated = /(.)\1{4}/.test(text);
  const thin = least > 12 && words < 3;
  if (text.length < least || HOLLOW.test(text) || repeated || thin) return 0;
  // Un nom ne se juge pas à sa longueur : il est noté, sans coup critique.
  if (short) return 1;
  const long = text.length >= least * 2.4 && words >= 9;
  const concrete = /\d|\s\p{Lu}\p{Ll}{3,}/u.test(text);
  return long || (concrete && text.length >= least * 1.5) ? 2 : 1;
}

/** Caractères qui manquent encore pour que le coup porte. */
export const missingCharacters = (answer: string, least: number) =>
  Math.max(0, least - answer.trim().length);
