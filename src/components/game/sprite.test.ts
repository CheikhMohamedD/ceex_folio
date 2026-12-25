import { existsSync, statSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { CRAFTS } from "@/content/crafts";
import { EXPLORER_POSE, outfitUrl, stillUrl } from "./sprite";

const file = (url: string) => path.join(process.cwd(), "public", url);

describe("les images du personnage", () => {
  const stills = [
    // La roue, le classeur et la rencontre ; puis le choix du projet, en garde.
    ...CRAFTS.map(({ outfit, pose }) => stillUrl(outfit, pose)),
    ...CRAFTS.map(({ outfit }) => stillUrl(outfit, 0)),
    ...(["guard", "hello", "talk", "victory"] as const).map((name) =>
      stillUrl("explo", EXPLORER_POSE[name]),
    ),
    "/jeu/poses/flou-0.webp",
  ];

  it.each([...new Set(stills)])("%s existe et reste légère", (url) => {
    expect(existsSync(file(url))).toBe(true);
    expect(statSync(file(url)).size).toBeLessThan(90 * 1024);
  });

  it("aucune planche de tenue ne dépasse 310 Ko", () => {
    for (const { outfit } of CRAFTS) {
      expect(statSync(file(outfitUrl(outfit))).size).toBeLessThan(310 * 1024);
    }
  });
});
