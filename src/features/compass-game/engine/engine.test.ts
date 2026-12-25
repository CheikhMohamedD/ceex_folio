import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { DOMAINS } from "@/lib/compass-game/state";
import { DOM } from "./data.js";
import { GAME_MARKUP } from "./markup";

const root = process.cwd();
const source = readdirSync(__dirname)
  .filter((name) => /\.(js|ts)$/.test(name) && !name.includes(".test."))
  .map((name) => readFileSync(path.join(__dirname, name), "utf8"))
  .join("\n");

describe("le moteur de la Boussole", () => {
  it("connaît les mêmes domaines que la base, dans le même ordre", () => {
    expect(DOM.map((domain: { id: string }) => domain.id)).toEqual([...DOMAINS]);
  });

  it("a une illustration, une grande image et un gardien par domaine", () => {
    for (const folder of ["", "hd", "jeu"]) {
      for (const domain of DOMAINS) {
        const file = path.join(root, "assets/boussole", folder, `${domain}.webp`);
        expect(existsSync(file), file).toBe(true);
      }
    }
  });

  it("ne cite que des icônes présentes dans la police réduite", () => {
    const css = readFileSync(path.join(__dirname, "../icons.css"), "utf8");
    const cited = [...source.matchAll(/\bti-([a-z][a-z0-9-]*)/g)].map((match) => match[1]);
    const missing = [...new Set(cited)].filter(
      // « ti-g » est une classe du jeu, pas une icône.
      (name) => name !== "g" && !css.includes(`.ti-${name}::before`),
    );
    expect(missing).toEqual([]);
  });

  it("n’a pas deux fois le même identifiant dans sa page", () => {
    const ids = [...GAME_MARKUP.matchAll(/\sid="([^"]+)"/g)].map((match) => match[1]);
    expect(ids.filter((id, index) => ids.indexOf(id) !== index)).toEqual([]);
  });

  it("n’appelle aucune adresse extérieure", () => {
    const urls = [...source.matchAll(/https?:\/\/[^\s"'`)\\]+/g)].map((match) => match[0]);
    expect(urls.filter((url) => !url.startsWith("http://www.w3.org/"))).toEqual([]);
  });
});
