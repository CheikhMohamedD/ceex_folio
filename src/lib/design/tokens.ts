import { AA, contrastRatio, type Hex } from "./contrast";

/**
 * Miroir TypeScript des couleurs déclarées dans src/app/globals.css.
 * Le CSS reste la source qui s'affiche ; ce fichier sert à calculer et à
 * documenter les contrastes. Un test vérifie que les deux disent la même chose.
 */

export const BASE_TOKENS = [
  "paper",
  "sheet",
  "kraft",
  "ink",
  "ink-soft",
  "rule",
  "stamp",
  "stamp-strong",
  "success",
  "error",
] as const;

export const ROLE_TOKENS = ["on-fill", "focus", "brume", "chair"] as const;

export type BaseToken = (typeof BASE_TOKENS)[number];
export type ColorToken = BaseToken | (typeof ROLE_TOKENS)[number];
export type Theme = "light" | "dark";

export const TOKENS: Record<ColorToken, Record<Theme, Hex>> = {
  paper: { light: "#f0e1c3", dark: "#14223a" },
  sheet: { light: "#fbf3e0", dark: "#1d3355" },
  kraft: { light: "#dcc79c", dark: "#2b4870" },
  ink: { light: "#14223a", dark: "#efe3cb" },
  "ink-soft": { light: "#3f4558", dark: "#d6cdbb" },
  rule: { light: "#cdb482", dark: "#3a5478" },
  stamp: { light: "#c4581a", dark: "#e08a2c" },
  "stamp-strong": { light: "#93400f", dark: "#eab04c" },
  success: { light: "#1f5d3d", dark: "#79c08a" },
  error: { light: "#a3241b", dark: "#ffb08d" },
  "on-fill": { light: "#fbf3e0", dark: "#0c1628" },
  focus: { light: "#93400f", dark: "#eab04c" },
  brume: { light: "#5b6070", dark: "#a3b0c6" },
  chair: { light: "#93400f", dark: "#ffc48d" },
};

export type ContrastKind = "text" | "large" | "ui";

export type ContrastRule = {
  fg: ColorToken;
  bg: ColorToken;
  kind: ContrastKind;
};

export const MINIMUM: Record<ContrastKind, number> = {
  text: AA.text,
  large: AA.largeText,
  ui: AA.nonText,
};

const surfaces = ["paper", "sheet"] as const;

/**
 * Toutes les paires que le système utilise. `large` = texte de 24 px et plus,
 * `ui` = trait, pastille, anneau de focus (WCAG 1.4.11).
 */
export const CONTRAST_RULES: ContrastRule[] = [
  ...surfaces.flatMap((bg) => [
    { fg: "ink", bg, kind: "text" } as const,
    { fg: "ink-soft", bg, kind: "text" } as const,
    { fg: "stamp-strong", bg, kind: "text" } as const,
    { fg: "stamp", bg, kind: "large" } as const,
    { fg: "success", bg, kind: "text" } as const,
    { fg: "error", bg, kind: "text" } as const,
    { fg: "brume", bg, kind: "text" } as const,
    { fg: "chair", bg, kind: "text" } as const,
    { fg: "focus", bg, kind: "ui" } as const,
  ]),
  { fg: "ink", bg: "kraft", kind: "text" },
  { fg: "focus", bg: "kraft", kind: "ui" },
  { fg: "on-fill", bg: "ink", kind: "text" },
  { fg: "on-fill", bg: "stamp-strong", kind: "text" },
];

export function ratio(fg: ColorToken, bg: ColorToken, theme: Theme): number {
  return contrastRatio(TOKENS[fg][theme], TOKENS[bg][theme]);
}

/** Vérifie chaque paire de CONTRAST_RULES dans les deux thèmes : total et réussites. */
export function contrastAudit(): { total: number; passing: number } {
  const checks = CONTRAST_RULES.flatMap((rule) =>
    (["light", "dark"] as const).map(
      (theme) => ratio(rule.fg, rule.bg, theme) >= MINIMUM[rule.kind],
    ),
  );
  return { total: checks.length, passing: checks.filter(Boolean).length };
}

/** Fond de référence pour afficher le contraste d'un token de texte. */
export const CONTRAST_REFERENCE: Partial<Record<ColorToken, ColorToken>> = {
  ink: "paper",
  "ink-soft": "paper",
  stamp: "paper",
  "stamp-strong": "paper",
  success: "sheet",
  error: "sheet",
};

/** Lit les déclarations `--nom: light-dark(#clair, #sombre)` d'une feuille CSS. */
export function parseCssTokens(css: string): Map<string, Record<Theme, string>> {
  const tokens = new Map<string, Record<Theme, string>>();
  const pattern = /--([a-z-]+):\s*light-dark\(\s*(#[0-9a-f]{6})\s*,\s*(#[0-9a-f]{6})\s*\)/gi;
  for (const match of css.matchAll(pattern)) {
    const [, name, light, dark] = match;
    if (name && light && dark) {
      tokens.set(name, { light: light.toLowerCase(), dark: dark.toLowerCase() });
    }
  }
  return tokens;
}
