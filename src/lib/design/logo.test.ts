// @vitest-environment node
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { LOGO } from "./logo";
import { TOKENS } from "./tokens";

const read = (file: string) => readFileSync(path.join(process.cwd(), file));
/** Largeur et hauteur d'un PNG, dans son en-tête. */
const pngSize = (data: Buffer) => [data.readUInt32BE(16), data.readUInt32BE(20)];

describe("le logo et ses icônes", () => {
  it("prend les couleurs du site", () => {
    expect(LOGO.tile).toBe(TOKENS.paper.dark);
    expect(LOGO.cream).toBe(TOKENS.sheet.light);
    expect(LOGO.gold).toBe(TOKENS["stamp-strong"].dark);
  });

  it("a donné ses initiales au favicon (sinon : node scripts/icones.mjs)", () => {
    const icon = read("src/app/icon.svg").toString();
    for (const part of [LOGO.c, LOGO.f, LOGO.tile, LOGO.cream, LOGO.gold]) {
      expect(icon).toContain(`"${part}"`);
    }
  });

  it.each([
    ["src/app/apple-icon.png", 180],
    ["public/icones/icone-192.png", 192],
    ["public/icones/icone-512.png", 512],
    ["public/icones/icone-maskable-512.png", 512],
  ])("%s mesure %i px de côté", (file, size) => {
    expect(pngSize(read(file))).toEqual([size, size]);
  });

  it("le favicon.ico contient 16, 32 et 48 px", () => {
    const ico = read("src/app/favicon.ico");
    const sizes = Array.from({ length: ico.readUInt16LE(4) }, (_, index) => ico[6 + 16 * index]);
    expect(sizes).toEqual([16, 32, 48]);
  });
});
