// @vitest-environment node
import { describe, expect, it } from "vitest";
import { localizedPath } from "./paths";

describe("adresses localisées", () => {
  it("laisse le français sans préfixe", () => {
    expect(localizedPath("/", "fr")).toBe("/");
    expect(localizedPath("/projets/seetkofii", "fr")).toBe("/projets/seetkofii");
    expect(localizedPath("/contact", "fr")).toBe("/contact");
  });

  it("préfixe l'anglais, ancres comprises", () => {
    expect(localizedPath("/", "en")).toBe("/en");
    expect(localizedPath("/projets/seetkofii", "en")).toBe("/en/projets/seetkofii");
    expect(localizedPath("/contact", "en")).toBe("/en/contact");
  });
});
