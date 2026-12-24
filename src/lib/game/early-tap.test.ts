import { beforeEach, describe, expect, it } from "vitest";
import { EARLY_TAP_SCRIPT, takeEarlyTap } from "./early-tap";

describe("le geste fait trop tôt", () => {
  beforeEach(() => {
    delete window.ceexTap;
    document.body.innerHTML = `<button data-early="mobile"><b>Mobile</b></button><button id="x">Autre</button>`;
  });

  it("est retenu, puis rendu une seule fois", () => {
    new Function(EARLY_TAP_SCRIPT)();
    document.getElementById("x")?.click();
    expect(window.ceexTap).toBeUndefined();
    document.querySelector("b")?.click();
    expect(takeEarlyTap()).toBe("mobile");
    // L'écran est prêt : le script n'écoute plus.
    document.querySelector("b")?.click();
    expect(takeEarlyTap()).toBeNull();
  });
});
