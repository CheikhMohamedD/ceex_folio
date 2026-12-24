import { describe, expect, it } from "vitest";
import { nearest, type Box } from "./focus";

const box = (left: number, top: number): Box => ({ left, top, width: 40, height: 40 });

describe("nearest", () => {
  const grid = [box(100, 0), box(200, 0), box(100, 100), box(0, 100)];

  it("prend le voisin direct avant le suivant", () => {
    expect(nearest(box(0, 0), grid, 1, 0)).toBe(0);
  });

  it("descend tout droit plutôt qu'en biais", () => {
    expect(nearest(box(0, 0), grid, 0, 1)).toBe(3);
  });

  it("ne rend rien au bord", () => {
    expect(nearest(box(200, 0), [box(0, 0)], 1, 0)).toBe(-1);
  });
});
