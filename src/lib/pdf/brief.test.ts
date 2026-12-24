import { describe, expect, it } from "vitest";
import { briefFileName, wrapText } from "./brief";

const width = (text: string) => text.length;

describe("le brief en PDF", () => {
  it("va à la ligne sans couper les mots qui tiennent", () => {
    expect(wrapText("vendre nos tissus et livrer", width, 12)).toEqual([
      "vendre nos",
      "tissus et",
      "livrer",
    ]);
  });

  it("coupe un mot plus long que la colonne, sans rien perdre", () => {
    const lines = wrapText("https://exemple.sn/une-adresse-tres-longue ok", width, 10);
    expect(lines.every((line) => line.length <= 10)).toBe(true);
    expect(lines.join("").replace(/ /g, "")).toBe("https://exemple.sn/une-adresse-tres-longueok");
  });

  it("garde les paragraphes", () => {
    expect(wrapText("un\n\ndeux", width, 10)).toEqual(["un", "deux"]);
  });

  it("nomme le fichier d'après le client, sans accents", () => {
    expect(briefFileName("brief-ceexfolio", "Aïssatou Ndiaye")).toBe(
      "brief-ceexfolio-aissatou-ndiaye.pdf",
    );
    expect(briefFileName("brief-ceexfolio", "")).toBe("brief-ceexfolio.pdf");
  });
});
