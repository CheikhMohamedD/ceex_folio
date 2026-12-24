import { describe, expect, it, vi } from "vitest";
import { gameSchema, type GameState } from "@/lib/compass-game/state";
import type { ActionResult } from "@/lib/coulisses/action-result";
import { createStore, type CollectionSnapshot } from "./store";

const quest = (t: string) => ({ k: "q", t, d: "maison", s: "r" });
const game = (quetes: Record<string, unknown>): GameState => gameSchema.parse({ quetes });
const titles = (snapshot: CollectionSnapshot) => snapshot.docs.map((doc) => doc.data().t);

function setup(answer: () => Promise<ActionResult> = async () => ({ ok: true })) {
  const write = vi.fn(answer);
  const read = vi.fn(async () => game({ a: quest("Une"), z: quest("Venue d’ailleurs") }));
  const store = createStore(game({ a: quest("Une") }), { write, read });
  const seen: unknown[][] = [];
  store.collection("quetes").onSnapshot((snapshot) => seen.push(titles(snapshot)));
  return { store, write, read, seen };
}

describe("createStore", () => {
  it("donne l’état de départ après le montage, pas pendant", async () => {
    const { seen } = setup();
    expect(seen).toEqual([]);
    await Promise.resolve();
    expect(seen).toEqual([["Une"]]);
  });

  it("envoie une écriture au serveur, puis prévient ceux qui écoutent", async () => {
    const { store, write, seen } = setup();
    await store.doc("quetes/b").set(quest("Deux"));
    expect(write).toHaveBeenCalledWith("quetes/b", quest("Deux"));
    expect(seen.at(-1)).toEqual(["Une", "Deux"]);
    await store.doc("quetes/a").delete();
    expect(write).toHaveBeenLastCalledWith("quetes/a", null);
    expect(seen.at(-1)).toEqual(["Deux"]);
  });

  it("revient en arrière et lève une erreur quand le serveur refuse", async () => {
    const { store, seen } = setup(async () => ({ ok: false, error: "invalid" }));
    await expect(store.doc("quetes/a").set(quest("Changée"))).rejects.toThrow(/refusée/);
    expect(seen.at(-1)).toEqual(["Une"]);
  });

  it("garde l’écriture la plus récente quand une plus ancienne échoue", async () => {
    let refuse: (result: ActionResult) => void = () => {};
    const answers = [
      () => new Promise<ActionResult>((resolve) => (refuse = resolve)),
      async (): Promise<ActionResult> => ({ ok: true }),
    ];
    const { store, seen } = setup(() => answers.shift()!());
    const first = store.doc("quetes/a").set(quest("Première"));
    await store.doc("quetes/a").set(quest("Seconde"));
    refuse({ ok: false, error: "invalid" });
    await expect(first).rejects.toThrow();
    expect(seen.at(-1)).toEqual(["Seconde"]);
  });

  it("reprend ce qui a changé ailleurs, sauf pendant une écriture", async () => {
    const { store, read, seen } = setup();
    await store.sync();
    expect(seen.at(-1)).toEqual(["Une", "Venue d’ailleurs"]);
    const writing = store.doc("quetes/c").set(quest("Trois"));
    await store.sync();
    expect(read).toHaveBeenCalledTimes(1);
    await writing;
  });

  it("ne réveille personne quand rien n’a changé", async () => {
    const { store, seen } = setup();
    await store.sync();
    const count = seen.length;
    await store.sync();
    expect(seen).toHaveLength(count);
  });
});
