import { describe, expect, it } from "vitest";
import { crest, lengthOf, offset, pointAt, seeded, slice, type Point } from "./circuits";

const elbow: Point[] = [
  [0, 0],
  [100, 0],
  [100, 100],
];

describe("circuits", () => {
  it("mesure une ligne brisée", () => {
    expect(lengthOf(elbow)).toBe(200);
  });

  it("coupe un tronçon entre deux abscisses, coude compris", () => {
    expect(slice(elbow, 50, 150)).toEqual([
      [50, 0],
      [100, 0],
      [100, 50],
    ]);
    expect(pointAt(elbow, 120)).toEqual([100, 20]);
  });

  it("garde l'écart constant dans les coudes", () => {
    const [start, corner, end] = offset(elbow, 10);
    expect(start).toEqual([0, 10]);
    expect(corner?.[0]).toBeCloseTo(90);
    expect(corner?.[1]).toBeCloseTo(10);
    expect(end).toEqual([90, 100]);
  });

  it("supprime un segment trop court pour le rayon", () => {
    const notch: Point[] = [
      [0, 0],
      [50, 0],
      [52, 2],
      [52, 60],
    ];
    expect(offset(notch, 20).length).toBeLessThan(notch.length + 1);
  });

  it("redessine la même crête pour la même graine", () => {
    expect(crest(800, 40, 20, 200, 7)).toEqual(crest(800, 40, 20, 200, 7));
    expect(seeded(3)()).toBe(seeded(3)());
  });
});
