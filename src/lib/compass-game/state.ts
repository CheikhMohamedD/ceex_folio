import * as z from "zod/mini";

/**
 * L'état du jeu, tel que le moteur le lit et l'écrit : des documents courts (`k`, `t`, `d`…)
 * hérités de l'artefact. Tout ce qui entre en base ou sort d'un fichier passe par ces
 * schémas ; server/ les traduit en colonnes. Module pur, testé seul.
 */

/** Les onze domaines : sept pour la vie, quatre pour bâtir. */
export const DOMAINS = [
  "maison",
  "couple",
  "famille",
  "sante",
  "esprit",
  "voyages",
  "entre",
  "free",
  "sal",
  "ops",
  "id",
] as const;
export type DomainId = (typeof DOMAINS)[number];

export const questId = z.string().check(z.regex(/^[\w-]{1,80}$/));
const domain = z.enum(DOMAINS);
const iso = z.string().check(z.refine((value) => !Number.isNaN(Date.parse(value))));
const day = z.string().check(z.regex(/^(\d{4}-\d{2}-\d{2})?$/));
const short = (max: number) => z.string().check(z.maxLength(max));

/** Une quête (`k: "q"`) ou un boss (`k: "b"`). */
export const questSchema = z.object({
  k: z.enum(["q", "b"]),
  /** Titre. */
  t: z.string().check(z.trim(), z.minLength(1), z.maxLength(200)),
  /** Domaine, puis les autres domaines où elle compte. */
  d: domain,
  aussi: z._default(z.array(domain).check(z.maxLength(10)), []),
  /** Taille d'une quête : rapide, chantier, projet. */
  s: z.optional(z.nullable(z.enum(["r", "c", "p"]))),
  /** Horizon d'un boss : court, moyen, long terme. */
  h: z.optional(z.nullable(z.enum(["ct", "mt", "lt"]))),
  xp: z._default(z.nullable(z.int().check(z.minimum(0), z.maximum(10_000))), null),
  /** Prérequis. */
  pre: z._default(z.array(questId).check(z.maxLength(60)), []),
  /** Échéance, AAAA-MM-JJ, ou rien. */
  quand: z._default(day, ""),
  note: z._default(short(2000), ""),
  /** Encore une proposition, à valider. */
  prop: z._default(z.boolean(), false),
  /** Date d'acquisition. */
  fait: z._default(z.nullable(iso), null),
  cree: z._default(z.union([iso, z.literal("")]), ""),
  /** Empreintes des questions du gardien validées. */
  gq: z._default(z.array(short(20)).check(z.maxLength(60)), []),
});
export type QuestDoc = z.output<typeof questSchema>;

/** Les questions d'un gardien : [question, conseil]. */
export const guardianSchema = z
  .array(z.tuple([short(300), short(300)]))
  .check(z.minLength(1), z.maxLength(20));
export type GuardianDoc = z.output<typeof guardianSchema>;

export const fightSchema = z.object({
  n: z.int().check(z.minimum(0), z.maximum(100_000)),
  max: z.int().check(z.minimum(0), z.maximum(100)),
  le: iso,
});
export type FightDoc = z.output<typeof fightSchema>;

/** Les fiches du joueur. `domaines` donne ses propres mots aux onze domaines. */
export const profileSchemas = {
  core: z.record(z.string().check(z.regex(/^\w{1,20}$/)), short(600)),
  suivi: z.object({ id: z.union([questId, z.literal("")]) }),
  gestes: z.object({
    sens: z.enum(["douce", "normale", "vive"]),
    vibre: z.boolean(),
    pages: z.boolean(),
  }),
  domaines: z.partialRecord(domain, z.object({ n: short(40), s: short(200) })),
} as const;
export type ProfileKey = keyof typeof profileSchemas;
export type ProfileDocs = { [Key in ProfileKey]?: z.output<(typeof profileSchemas)[Key]> };
export const PROFILE_KEYS = Object.keys(profileSchemas) as ProfileKey[];
export const isProfileKey = (key: string): key is ProfileKey =>
  (PROFILE_KEYS as string[]).includes(key);

/** Toute la partie : ce que la page charge, et ce que contient une sauvegarde. */
export const gameSchema = z.object({
  quetes: z.record(questId, questSchema),
  gardiens: z._default(z.record(questId, guardianSchema), {}),
  combats: z._default(z.record(questId, fightSchema), {}),
  profil: z._default(
    z.object({
      core: z.optional(profileSchemas.core),
      suivi: z.optional(profileSchemas.suivi),
      gestes: z.optional(profileSchemas.gestes),
      domaines: z.optional(profileSchemas.domaines),
    }),
    {},
  ),
});
export type GameState = z.output<typeof gameSchema>;

/** Le fichier de sauvegarde : une partie, avec de quoi reconnaître le format. */
export const SAVE_APP = "la-boussole";
export const SAVE_VERSION = 1;
const saveSchema = z.object({
  app: z.literal(SAVE_APP),
  version: z.literal(SAVE_VERSION),
  partie: gameSchema,
});
export type SaveFile = { app: string; version: number; date: string; partie: GameState };

export function toSaveFile(state: GameState, date: Date): SaveFile {
  return { app: SAVE_APP, version: SAVE_VERSION, date: date.toISOString(), partie: state };
}

/** Lit une sauvegarde ; null si ce n'en est pas une, ou si une quête est illisible. */
export function parseSaveFile(json: unknown): GameState | null {
  const parsed = saveSchema.safeParse(json);
  return parsed.success ? parsed.data.partie : null;
}
