import type { GameState } from "@/lib/compass-game/state";
import type { ActionResult } from "@/lib/coulisses/action-result";

type Doc = Record<string, unknown>;
type Docs = Map<string, Doc>;

export type DocSnapshot = { id: string; exists: boolean; data: () => Doc };
export type CollectionSnapshot = { docs: DocSnapshot[] };

/** Ce que le moteur attend d'une base : des documents qu'on écoute, écrit et supprime. */
export type CompassStore = {
  collection: (name: string) => { onSnapshot: (listener: (s: CollectionSnapshot) => void) => void };
  doc: (path: string) => {
    onSnapshot: (listener: (snapshot: DocSnapshot) => void) => void;
    set: (value: Doc) => Promise<void>;
    delete: () => Promise<void>;
  };
  /** Relit la partie : ce qui a changé sur un autre appareil arrive à l'écran. */
  sync: () => Promise<void>;
};

type Backend = {
  write: (path: string, value: Doc | null) => Promise<ActionResult>;
  read: () => Promise<GameState>;
};

function toDocs(state: GameState): Docs {
  const docs: Docs = new Map();
  for (const [id, quest] of Object.entries(state.quetes)) docs.set(`quetes/${id}`, quest);
  for (const [id, fight] of Object.entries(state.combats)) docs.set(`combats/${id}`, fight);
  for (const [key, value] of Object.entries(state.profil)) {
    if (value) docs.set(`profil/${key}`, value as Doc);
  }
  docs.set("gardiens/tous", { q: state.gardiens });
  return docs;
}

const same = (a: Doc | undefined, b: Doc | undefined) => JSON.stringify(a) === JSON.stringify(b);
const collectionOf = (path: string) => path.slice(0, path.indexOf("/"));

/**
 * La mémoire du jeu, entre le moteur et la base. Une écriture se voit tout de suite, puis
 * part au serveur ; refusée, elle est annulée et l'erreur remonte au moteur, qui prévient.
 */
export function createStore(initial: GameState, backend: Backend): CompassStore {
  let docs = toDocs(initial);
  let writing = 0;
  const listeners = new Set<{ covers: (path: string) => boolean; emit: () => void }>();

  const snapshot = (path: string): DocSnapshot => {
    const data = docs.get(path);
    return {
      id: path.slice(path.indexOf("/") + 1),
      exists: Boolean(data),
      data: () => ({ ...data }),
    };
  };

  function listen(covers: (path: string) => boolean, emit: () => void) {
    listeners.add({ covers, emit });
    // Comme une vraie base : la première réponse arrive après le montage du moteur.
    queueMicrotask(emit);
  }

  function changed(paths: string[]) {
    for (const listener of listeners) if (paths.some(listener.covers)) listener.emit();
  }

  async function write(path: string, value: Doc | null) {
    const before = docs.get(path);
    if (value) docs.set(path, value);
    else docs.delete(path);
    writing++;
    try {
      const result = await backend.write(path, value);
      if (!result.ok) throw new Error(`Écriture refusée : ${path}`);
      changed([path]);
    } catch (error) {
      // Une écriture plus récente au même endroit garde la main.
      if (same(docs.get(path), value ?? undefined)) {
        if (before) docs.set(path, before);
        else docs.delete(path);
        changed([path]);
      }
      throw error;
    } finally {
      writing--;
    }
  }

  return {
    collection: (name) => ({
      onSnapshot: (listener) =>
        listen(
          (path) => collectionOf(path) === name,
          () =>
            listener({
              docs: [...docs.keys()].filter((path) => collectionOf(path) === name).map(snapshot),
            }),
        ),
    }),
    doc: (path) => ({
      onSnapshot: (listener) =>
        listen(
          (other) => other === path,
          () => listener(snapshot(path)),
        ),
      set: (value) => write(path, value),
      delete: () => write(path, null),
    }),
    async sync() {
      if (writing > 0) return;
      const fresh = toDocs(await backend.read());
      // Une écriture partie pendant la lecture l'emporte sur ce qu'on vient de lire.
      if (writing > 0) return;
      const paths = [...new Set([...docs.keys(), ...fresh.keys()])].filter(
        (path) => !same(docs.get(path), fresh.get(path)),
      );
      docs = fresh;
      changed(paths);
    },
  };
}
