"use server";

import { refresh } from "next/cache";
import {
  fightSchema,
  isProfileKey,
  parseSaveFile,
  profileSchemas,
  questId,
  questSchema,
  type GameState,
} from "@/lib/compass-game/state";
import { INVALID, OK, type ActionResult } from "@/lib/coulisses/action-result";
import { requireOwner } from "@/server/owner";
import {
  deleteQuest,
  loadGame,
  replaceGame,
  saveFight,
  saveProfile,
  saveQuest,
} from "@/server/repositories/compass-game.repo";

/**
 * Une écriture du jeu : un document entier, à son chemin (`quetes/…`, `combats/…`,
 * `profil/…`). Le moteur affiche le changement tout de suite et revient en arrière si la
 * réponse n'est pas bonne ; aucune page n'est à rafraîchir.
 */
export async function writeGame(path: string, value: unknown): Promise<ActionResult> {
  await requireOwner();
  const [collection, id = "", ...rest] = String(path).split("/");
  if (rest.length > 0 || !questId.safeParse(id).success) return INVALID;

  if (collection === "quetes") {
    if (value === null) {
      await deleteQuest(id);
      return OK;
    }
    const quest = questSchema.safeParse(value);
    if (!quest.success) return INVALID;
    await saveQuest(id, quest.data);
    return OK;
  }
  if (collection === "combats") {
    const fight = fightSchema.safeParse(value);
    if (!fight.success) return INVALID;
    await saveFight(id, fight.data);
    return OK;
  }
  if (collection === "profil" && isProfileKey(id)) {
    const profile = profileSchemas[id].safeParse(value);
    if (!profile.success) return INVALID;
    await saveProfile(id, profile.data);
    return OK;
  }
  return INVALID;
}

/** La partie telle qu'elle est en base : relue quand on revient sur l'onglet. */
export async function readGame(): Promise<GameState> {
  await requireOwner();
  return loadGame();
}

export type RestoreResult = { ok: true; quests: number } | { ok: false; error: "file" | "format" };

/** Une sauvegarde pèse quelques dizaines de kilo-octets : 1 Mo laisse de la marge. */
const MAX_BYTES = 1024 * 1024;

/** Restaure une sauvegarde : elle remplace la partie en cours. */
export async function restoreGame(
  _previous: RestoreResult | null,
  formData: FormData,
): Promise<RestoreResult> {
  await requireOwner();
  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0 || file.size > MAX_BYTES) {
    return { ok: false, error: "file" };
  }
  let json: unknown;
  try {
    json = JSON.parse(await file.text());
  } catch {
    return { ok: false, error: "format" };
  }
  const state = parseSaveFile(json);
  if (!state) return { ok: false, error: "format" };
  const quests = await replaceGame(state);
  refresh();
  return { ok: true, quests };
}
