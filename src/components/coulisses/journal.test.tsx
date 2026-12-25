import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Journal, type JournalGroup } from "./journal";

vi.mock("@/lib/game/sound", () => ({ play: vi.fn() }));

// jsdom ne connaît pas les préférences de l’écran : on demande le calme.
vi.stubGlobal("matchMedia", () => ({ matches: true }));

const COPY = {
  search: "Chercher",
  close: "Fermer la fiche",
  none: "Rien ne correspond",
  list: "Liste",
  choose: "Choisis une ligne",
  reset: "Tout afficher",
};
const entry = (id: string, title: string) => ({
  id,
  tone: "dispo" as const,
  icon: "star" as const,
  title,
  notes: [{ text: "Atelier" }],
  detail: <p>Fiche de {title}</p>,
});
const GROUPS: JournalGroup[] = [
  { key: "vide", title: "Rien ici", entries: [] },
  { key: "court", title: "Court terme", entries: [entry("a", "Scier"), entry("b", "Poncer")] },
  { key: "long", title: "Long terme", entries: [entry("c", "Élever les murs")] },
];

const show = (props: Partial<Parameters<typeof Journal>[0]> = {}) =>
  render(
    <Journal
      title="Tâches"
      copy={COPY}
      chapters={null}
      empty={<p>Aucune tâche</p>}
      groups={GROUPS}
      {...props}
    />,
  );
const sheet = () => screen.getByRole("complementary");

afterEach(cleanup);

describe("Journal", () => {
  it("ouvre la première ligne, et cache les groupes vides", () => {
    show();
    expect(within(sheet()).getByText("Fiche de Scier")).toBeTruthy();
    expect(screen.queryByText("Rien ici")).toBeNull();
    expect(screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent)).toEqual([
      "01Court terme",
      "02Long terme",
    ]);
  });

  it("ouvre la ligne choisie, ou celle du lien", () => {
    show({ initial: "c" });
    expect(within(sheet()).getByText("Fiche de Élever les murs")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: /Poncer/ }));
    expect(within(sheet()).getByText("Fiche de Poncer")).toBeTruthy();
    expect(screen.getByRole("button", { name: /Poncer/ }).getAttribute("aria-current")).toBe(
      "true",
    );
  });

  it("cherche sans tenir compte des accents ni des majuscules", () => {
    show();
    const search = screen.getByRole("searchbox");
    fireEvent.change(search, { target: { value: "ELEVER" } });
    expect(screen.queryByRole("button", { name: /Scier/ })).toBeNull();
    expect(within(sheet()).getByText("Fiche de Élever les murs")).toBeTruthy();
    fireEvent.change(search, { target: { value: "béton" } });
    expect(screen.getByText("Rien ne correspond")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Tout afficher" }));
    expect(screen.getByRole("button", { name: /Scier/ })).toBeTruthy();
  });

  it("dit quoi faire quand la liste est vide", () => {
    show({ groups: [] });
    expect(screen.getByText("Aucune tâche")).toBeTruthy();
    expect(within(sheet()).getByText("Choisis une ligne")).toBeTruthy();
  });
});
