import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import GameError from "./(jeu)/[locale]/coulisses/boussole/error";
import PostError from "./(jeu)/[locale]/coulisses/(postes)/error";
import SiteError from "./(site)/[locale]/error";

let pathname = "/";
// Le décor se dessine sur un canvas, que jsdom n'a pas.
vi.mock("@/components/game/scene-ground", () => ({ SceneGround: () => null }));
vi.mock("next/navigation", () => ({ usePathname: () => pathname }));

/** Une page qui casse dit ce qui s'est passé, et propose deux sorties. */
describe("les pages de panne", () => {
  beforeEach(() => void vi.spyOn(console, "error").mockImplementation(() => {}));
  afterEach(cleanup);

  it.each([
    ["le site en français", SiteError, "/services", "Réessayer", "/"],
    ["le site en anglais", SiteError, "/en/services", "Try again", "/en"],
    ["un poste des Coulisses", PostError, "/coulisses", "Réessayer", "/coulisses/boussole"],
    ["La Boussole", GameError, "/coulisses/boussole", "Réessayer", "/coulisses"],
  ])("%s", (_name, Page, path, retry, home) => {
    pathname = path;
    const reset = vi.fn();
    render(<Page error={new Error("base muette")} reset={reset} />);
    expect(screen.getByRole("heading", { level: 1 }).textContent).not.toBe("");
    fireEvent.click(screen.getByRole("button", { name: retry }));
    expect(reset).toHaveBeenCalledOnce();
    expect(screen.getAllByRole("link").map((link) => link.getAttribute("href"))).toContain(home);
  });
});
