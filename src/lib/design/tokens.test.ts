// @vitest-environment node
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { contrastAudit, CONTRAST_RULES, MINIMUM, parseCssTokens, ratio, TOKENS } from "./tokens";

const css = readFileSync(path.join(process.cwd(), "src/app/globals.css"), "utf8");
const cssTokens = parseCssTokens(css);

describe("miroir TypeScript des tokens", () => {
  it.each(Object.entries(TOKENS))("--%s a les mêmes valeurs dans globals.css", (name, values) => {
    expect(cssTokens.get(name)).toEqual(values);
  });

  it("ne laisse aucune couleur de globals.css hors du miroir", () => {
    const missing = [...cssTokens.keys()].filter((name) => !(name in TOKENS));
    expect(missing).toEqual([]);
  });
});

describe("contrastes WCAG 2.2 AA, en clair et en sombre", () => {
  const cases = CONTRAST_RULES.flatMap((rule) =>
    (["light", "dark"] as const).map((theme) => ({ ...rule, theme })),
  );

  it.each(cases)("$fg sur $bg : $kind, thème $theme", ({ fg, bg, kind, theme }) => {
    expect(ratio(fg, bg, theme)).toBeGreaterThanOrEqual(MINIMUM[kind]);
  });

  it("vérifie chaque paire dans les deux thèmes", () => {
    expect(contrastAudit()).toEqual({ total: cases.length, passing: cases.length });
  });

  it("vérifie toutes les couleurs de texte sur le papier et la feuille", () => {
    const textTokens = ["ink", "ink-soft", "stamp-strong", "success", "error"];
    for (const fg of textTokens) {
      for (const bg of ["paper", "sheet"]) {
        expect(CONTRAST_RULES).toContainEqual({ fg, bg, kind: "text" });
      }
    }
  });
});
