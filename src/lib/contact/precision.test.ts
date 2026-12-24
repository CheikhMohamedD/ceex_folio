import { describe, expect, it } from "vitest";
import { missingCharacters, precisionOf } from "./precision";

describe("précision d'une réponse", () => {
  it("juge trop vague une réponse courte ou creuse", () => {
    expect(precisionOf("un site", 30)).toBe(0);
    expect(precisionOf("je ne sais pas trop", 14)).toBe(0);
    expect(precisionOf("tout le monde", 10)).toBe(0);
    expect(precisionOf("aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa", 14)).toBe(0);
  });

  it("accepte une phrase nette", () => {
    expect(precisionOf("vendre nos tissus et livrer les clientes", 30)).toBe(1);
  });

  it("récompense un chiffre, un nom propre ou une réponse développée", () => {
    expect(precisionOf("Vingt livreurs et 2 personnes au bureau", 14)).toBe(2);
    expect(precisionOf("mes clientes à Dakar, sur leur téléphone", 14)).toBe(2);
    expect(
      precisionOf(
        "nos livreurs perdent leurs courses quand le réseau coupe et les clients se plaignent",
        30,
      ),
    ).toBe(2);
  });

  it("compte ce qui manque", () => {
    expect(missingCharacters("  abc ", 10)).toBe(7);
    expect(missingCharacters("assez long pour passer", 10)).toBe(0);
  });
});
