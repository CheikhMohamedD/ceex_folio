import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { GAME_MARKUP } from "./engine/markup";

const sheet = readFileSync(
  path.join(process.cwd(), "src/components/coulisses/coulisses.css"),
  "utf8",
);

/** Les sélecteurs de la feuille, sans leurs états ni leurs pseudo-éléments. */
const selectors = [...sheet.replace(/\/\*[\s\S]*?\*\//g, "").matchAll(/([^{};]+)\{/g)]
  .map(([, prelude]) => prelude!.trim())
  .filter((prelude) => !prelude.startsWith("@") && !/^(from|to|[\d.]+%)/.test(prelude))
  .map((prelude) =>
    prelude.replace(/::[\w-]+(\([^)]*\))?|:(hover|active|focus|focus-visible|focus-within)\b/g, ""),
  );

describe("la feuille des Coulisses", () => {
  // La Boussole est la copie de son artefact : elles partagent la page, pas ces règles.
  it("ne touche aucun élément de La Boussole", () => {
    document.body.innerHTML = GAME_MARKUP;
    expect(selectors.length).toBeGreaterThan(50);
    expect(selectors.filter((selector) => document.querySelector(selector))).toEqual([]);
  });
});
