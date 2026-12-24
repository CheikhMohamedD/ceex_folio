import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { OWNER_GITHUB_ID, SESSION_COOKIE } from "./support/coulisses-env";
import { createSession, readQuest, resetDatabase } from "./support/database";

/**
 * La Boussole, le jeu, sur une vraie base : importer une partie, jouer, retrouver ce qu'on
 * a joué. À 360 px au doigt, et à 1 440 px. Les tests se suivent et partagent la base.
 */
test.describe.configure({ mode: "serial" });

const GAME = "/coulisses/boussole";
const SAVE = {
  app: "la-boussole",
  version: 1,
  partie: {
    quetes: {
      "t-lampe": { k: "q", t: "Changer la lampe", d: "maison", s: "r" },
      "t-mur": { k: "q", t: "Peindre le mur", d: "maison", s: "c", pre: ["t-lampe"] },
      "b-maison": { k: "b", t: "Maison prête", d: "maison", h: "ct", pre: ["t-lampe", "t-mur"] },
    },
    gardiens: { "t-lampe": [["La lampe éclaire-t-elle ?", "Achète l’ampoule d’abord."]] },
    combats: {},
    profil: { core: { nom: "Joueur de test" }, domaines: { maison: { n: "Chez moi", s: "" } } },
  },
};

let ownerCookie = "";

test.beforeAll(async () => {
  await resetDatabase();
  ownerCookie = await createSession(OWNER_GITHUB_ID, "Cheikh Diack");
});

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const baseURL = test.info().project.use.baseURL ?? "";
  await page.context().addCookies([{ name: SESSION_COOKIE, value: ownerCookie, url: baseURL }]);
});

/** Ouvre une page du jeu et attend que la partie soit chargée. */
async function play(page: Page, hash = "#carte") {
  await page.goto(`${GAME}${hash}`);
  await expect(page.locator("#sauve")).toContainText("Partie sauvegardée");
}

/** Attend que la dernière écriture soit arrivée en base. */
const saved = (page: Page) =>
  expect(page.locator("#sauve")).toHaveText("Partie sauvegardée", { timeout: 10_000 });

test("une partie vide propose de restaurer une sauvegarde", async ({ page }) => {
  await play(page);
  await expect(page.getByText("Partie vide")).toBeVisible();
  await page.getByRole("button", { name: "Restaurer" }).click();
  const notebooks = page.getByRole("dialog", { name: "Tes carnets" });
  await expect(notebooks).toBeVisible();

  const file = notebooks.locator("#c-fichier");
  await file.setInputFiles({
    name: "autre.json",
    mimeType: "application/json",
    buffer: Buffer.from('{"projects":[]}'),
  });
  await expect(notebooks.getByRole("status")).toHaveText(
    "Ce fichier n’est pas une sauvegarde de la Boussole.",
  );

  await file.setInputFiles({
    name: "partie.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify(SAVE)),
  });
  await expect(notebooks).toBeHidden();
  await expect(page.locator("#toast")).toContainText("3 quêtes");
  expect(await readQuest("Changer la lampe")).toEqual({ done: false, domain: "maison" });
});

test("une quête s'acquiert en répondant à son gardien, et le reste", async ({ page }) => {
  await play(page, "#journal");
  // Le nom du domaine vient de la fiche du joueur, pas du code.
  await expect(page.locator("#liste-journal")).toContainText("Chez moi");
  await page.locator(".jq", { hasText: "Changer la lampe" }).click();
  await page
    .locator("#parch")
    .getByRole("button", { name: /Acquérir la quête/i })
    .click();

  const arena = page.locator("#arene");
  await expect(arena).toBeVisible();
  await expect(arena.getByText("La lampe éclaire-t-elle ?")).toBeVisible();
  await arena.getByRole("button", { name: /Oui, c’est fait/ }).click();
  await arena.getByRole("button", { name: "Récolter la récompense" }).click();
  await expect(arena).toBeHidden();
  await saved(page);
  expect(await readQuest("Changer la lampe")).toEqual({ done: true, domain: "maison" });

  await play(page, "#journal");
  await expect(page.locator(".jq", { hasText: "Changer la lampe" })).toHaveCount(0);
  // Son prérequis tombé, la suivante est devenue disponible.
  await expect(page.locator(".jq", { hasText: "Peindre le mur" })).toBeVisible();
});

test("une quête s'écrit, se modifie et se supprime", async ({ page }) => {
  await play(page, "#journal");
  await page.locator("#nouvelle").click();
  const form = page.locator("#dlg-quete");
  await form.getByLabel("Titre", { exact: true }).fill("Appeler le peintre");
  await form.locator("#f-d").selectOption("maison");
  await form.getByRole("button", { name: /Enregistrer/ }).click();
  await expect(form).toBeHidden();
  await saved(page);
  expect(await readQuest("Appeler le peintre")).toEqual({ done: false, domain: "maison" });

  await page.reload();
  await saved(page);
  await page.locator(".jq", { hasText: "Appeler le peintre" }).click();
  await page
    .locator("#parch")
    .getByRole("button", { name: /Modifier/ })
    .click();
  await form.getByRole("button", { name: "Supprimer la quête" }).click();
  await expect(form).toBeHidden();
  await saved(page);
  await expect.poll(() => readQuest("Appeler le peintre")).toBeNull();
});

test("sans réseau, le jeu le dit, puis enregistre au retour", async ({ page, context }) => {
  await play(page, "#journal");
  await page.waitForLoadState("networkidle");
  await context.setOffline(true);
  await expect(page.locator("#toast")).toContainText("Hors ligne");
  await page.locator("#nouvelle").click();
  const form = page.locator("#dlg-quete");
  await form.getByLabel("Titre", { exact: true }).fill("Acheter du sable");
  await form.locator("#f-d").selectOption("maison");
  await form.getByRole("button", { name: /Enregistrer/ }).click();
  await expect(page.locator("#toast")).toContainText("partira au retour du réseau");
  await expect(page.locator(".jq", { hasText: "Acheter du sable" })).toHaveCount(0);

  await context.setOffline(false);
  await expect(page.locator(".jq", { hasText: "Acheter du sable" })).toBeVisible();
  await saved(page);
  expect(await readQuest("Acheter du sable")).toEqual({ done: false, domain: "maison" });
});

test("un boss s'affronte dans l'arène", async ({ page }) => {
  await play(page, "#boss");
  // Le premier boss est déjà choisi : son panneau propose de l'affronter.
  await page.locator('#bs-d [data-affronte="b-maison"]').click();
  const arena = page.locator("#arene");
  await expect(arena).toBeVisible();
  await expect(arena.locator("#ar-nom")).toHaveText("Maison prête");
  // Une quête acquise vaut une attaque.
  await arena.getByRole("button", { name: /Changer la lampe/ }).click();
  await expect(arena.locator("#pv-l span")).not.toHaveText("3 000 / 3 000");
});

test("la partie se télécharge et se relit", async ({ page }) => {
  await play(page);
  const response = await page.request.get(`${GAME}/partie.json`);
  expect(response.status()).toBe(200);
  expect(response.headers()["cache-control"]).toContain("no-store");
  const save = (await response.json()) as typeof SAVE;
  expect(save).toMatchObject({ app: "la-boussole", version: 1 });
  expect(Object.keys(save.partie.quetes).sort()).toEqual(
    expect.arrayContaining(["b-maison", "t-lampe", "t-mur"]),
  );
});

test("les carnets mènent aux autres pages, et elles ramènent au jeu", async ({ page }) => {
  // Au téléphone, l'en-tête reste celui du jeu : les carnets s'ouvrent depuis Cheikh Core.
  await play(page, "#core");
  await page
    .getByRole("button", { name: /^Carnets/ })
    .filter({ visible: true })
    .click();
  await page.getByRole("link", { name: /^Projets/ }).click();
  await expect(page).toHaveURL(/\/coulisses\/boussole\/projets$/);
  await page
    .getByRole("navigation", { name: "Coulisses" })
    .getByRole("link", { name: /Boussole/ })
    .click();
  await expect(page.locator("#sauve")).toContainText("Partie sauvegardée");
});

test("chaque page du jeu tient dans l'écran et reste accessible", async ({ page }) => {
  for (const hash of ["#carte", "#identite", "#possibles", "#boss", "#journal", "#core"]) {
    await page.goto("about:blank");
    await play(page, hash);
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow, hash).toBeLessThanOrEqual(0);
    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
      .analyze();
    const violations = results.violations.map(
      ({ id, nodes }) => `${id} : ${nodes.map((node) => node.target.join(" ")).join(" | ")}`,
    );
    expect(violations, hash).toEqual([]);
  }
});
