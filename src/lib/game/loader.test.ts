import { describe, expect, it } from "vitest";
import { advance, LOADER_INIT_SCRIPT } from "./loader";
import { pauseAfter } from "./typewriter";

describe("la course du chargement", () => {
  it("ne dépasse jamais ce qui est vraiment chargé", () => {
    expect(advance(39, 40, 1, { hurry: true })).toBe(40);
  });

  it("va plus vite pour un visiteur déjà connu", () => {
    const once = advance(0, 100, 0.1, { hurry: false });
    expect(advance(0, 100, 0.1, { hurry: true })).toBeGreaterThan(once);
  });

  it("ne couvre que l'accueil", () => {
    expect(LOADER_INIT_SCRIPT).toContain("location.pathname");
  });
});

describe("la voix de Cheikh", () => {
  it("respire après un point, un peu moins après une virgule", () => {
    expect(pauseAfter(".")).toBeGreaterThan(pauseAfter(","));
    expect(pauseAfter(",")).toBeGreaterThan(pauseAfter("a"));
  });
});
