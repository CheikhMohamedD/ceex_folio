import type { BreakdownCopy } from "@/components/game/breakdown";

/**
 * Les textes des pages de panne. À part des messages : une page d'erreur est rendue dans le
 * navigateur, où aucune traduction ne voyage, et elle doit marcher quand le reste casse.
 */
export const BREAKDOWN: Record<"fr" | "en", BreakdownCopy> = {
  fr: {
    speaker: "Panne",
    title: "Le flou a gagné cette manche",
    text: "La page n’a pas pu s’afficher : le serveur ou ta connexion a lâché. Réessaie : ça suffit le plus souvent.",
    retry: "Réessayer",
    home: "Retour à l’accueil",
  },
  en: {
    speaker: "Breakdown",
    title: "The blur won this round",
    text: "The page couldn’t load: the server or your connection dropped. Try again: that’s usually enough.",
    retry: "Try again",
    home: "Back to the home page",
  },
};
