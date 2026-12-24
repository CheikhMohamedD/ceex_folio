import { z } from "zod";

/** En-tête de chaque étude de cas (export `metadata` du MDX), vérifié au chargement. */
export const caseStudyMetadata = z.object({
  title: z.string().min(1),
  /** Type de projet, sur le dossier : « Plateforme web »… */
  type: z.string().min(1),
  /** Une phrase, sur le carton du dossier. */
  summary: z.string().min(1).max(140),
  /** Description pour les moteurs et les partages, 160 caractères au plus. */
  description: z.string().min(1).max(160),
  /** Chiffre clé et ce qu'il compte ; vrai ou absent. */
  figure: z.object({ value: z.string().min(1), label: z.string().min(1) }).optional(),
  /** Légendes des trois images, dans l'ordre du registre. */
  captions: z.tuple([z.string().min(1), z.string().min(1), z.string().min(1)]),
  /** À retenir : un titre, puis une phrase. */
  takeaways: z.array(z.object({ title: z.string().min(1), text: z.string().min(1) })).min(1),
});

export type CaseStudyMetadata = z.infer<typeof caseStudyMetadata>;
