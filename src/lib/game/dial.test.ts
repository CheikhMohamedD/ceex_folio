import { describe, expect, it } from "vitest";
import { distanceFrom, nearestNotch, notchOf } from "./dial";

describe("le cadran des métiers", () => {
  it("prend le chemin le plus court, par-dessus le zéro", () => {
    expect(distanceFrom(6, 0, 7)).toBe(-1);
    expect(distanceFrom(0, 6, 7)).toBe(1);
    expect(distanceFrom(3, 3, 7)).toBe(0);
  });

  it("enclenche le métier le plus proche", () => {
    expect(notchOf(6.6, 7)).toBe(0);
    expect(notchOf(-0.7, 7)).toBe(6);
  });

  it("avance d'au moins un cran sur un coup sec", () => {
    expect(nearestNotch(0.1, 0, 1, -0.05)).toBe(1);
    expect(nearestNotch(0.1, 0, 0, 0)).toBe(0);
  });

  it("limite l'élan", () => {
    expect(nearestNotch(0, 0, 1, -50)).toBe(2);
  });
});
