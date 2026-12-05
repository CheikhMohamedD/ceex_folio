import { beforeEach, describe, expect, it, type Mock } from "vitest";

/**
 * Niveau 3 de la défense des Coulisses : chaque Server Action commence par requireOwner().
 * Sans propriétaire, elle s'arrête là, avant toute lecture ou écriture en base, quoi
 * qu'on lui envoie. Chaque feature décrit un appel valide de chacune de ses actions ;
 * cette suite vérifie qu'aucune n'est oubliée, et que toutes sont gardées.
 */
export type GuardedCall = [name: string, call: () => Promise<unknown>];

export const RECORD_ID = "cmvd05ggg00027p7d8nwnqqzm";

export function form(fields: Record<string, string>): FormData {
  const data = new FormData();
  for (const [name, value] of Object.entries(fields)) data.set(name, value);
  return data;
}

export function describeOwnerGuard(
  feature: string,
  actions: Record<string, unknown>,
  calls: GuardedCall[],
  mocks: { requireOwner: Mock; writes: Mock },
) {
  const { requireOwner, writes } = mocks;

  describe(`Server Actions de ${feature}`, () => {
    beforeEach(() => {
      requireOwner.mockReset();
      writes.mockReset();
    });

    it("sont toutes couvertes", () => {
      const exported = Object.entries(actions)
        .filter(([, value]) => typeof value === "function")
        .map(([name]) => name);
      expect(calls.map(([name]) => name).sort()).toEqual(exported.sort());
    });

    it.each(calls)("%s s'arrête sans propriétaire, avant la base", async (_, call) => {
      requireOwner.mockRejectedValue(new Error("NEXT_REDIRECT"));
      await expect(call()).rejects.toThrow("NEXT_REDIRECT");
      expect(requireOwner).toHaveBeenCalledOnce();
      expect(writes).not.toHaveBeenCalled();
    });

    it.each(calls)("%s écrit pour le propriétaire", async (_, call) => {
      requireOwner.mockResolvedValue({ id: "owner", name: "Cheikh", image: null });
      writes.mockResolvedValue({ id: RECORD_ID });
      await call();
      expect(writes).toHaveBeenCalled();
    });
  });
}
