import { expect, test, type Page } from "@playwright/test";

/** Les écrans que l'artefact n'a pas : ils se jouent comme les autres. */

const visit = async (page: Page, path: string) => {
  await page.addInitScript(() => {
    sessionStorage.setItem("ceex-charge", "1");
    localStorage.setItem("ceex-connu", "true");
  });
  return page.goto(path);
};

test("les services se choisissent, puis mènent au combat déjà commencé", async ({ page }) => {
  await visit(page, "/services");
  await page.getByRole("link", { name: /Application mobile/ }).click();
  await expect(page).toHaveURL(/\/services\/application-mobile$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Application mobile");
  await expect(page.getByRole("list").getByText("Le prototype, puis un test")).toBeVisible();
  await page.getByRole("link", { name: "Démarrer un projet" }).click();
  await expect(page).toHaveURL(/\/contact\/parcours\?projet=mobile$/);
  await expect(page.getByRole("heading", { level: 2 })).toHaveText(/Que doit faire ce projet/, {
    timeout: 12_000,
  });
});

test("au clavier, les flèches changent de service et Échap remonte aux services", async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, "Les flèches se jouent sur un ordinateur.");
  await visit(page, "/services/site-web");
  const title = page.locator("h1:visible");
  await page.waitForTimeout(400);
  await page.keyboard.press("ArrowRight");
  await expect(title).toHaveText("Application mobile");
  await page.keyboard.press("ArrowLeft");
  await expect(title).toHaveText("Création de site web");
  await page.keyboard.press("Escape");
  await expect(page).toHaveURL(/\/services$/);
});

test("le colophon : un intercalaire à la fois, et une adresse pour chacun", async ({
  page,
  isMobile,
}) => {
  await visit(page, "/colophon#mesures");
  const menu = page.getByRole("navigation", { name: "Sommaire" });
  const open = (name: string) => page.getByRole("heading", { level: 2, name });
  await expect(open("Scores")).toBeInViewport();
  await expect(open("Palette")).toBeHidden();

  await menu.getByRole("link", { name: "Pièces" }).click();
  await expect(page).toHaveURL(/#pieces$/);
  await expect(open("Pièces")).toBeVisible();
  await expect(open("Scores")).toBeHidden();

  if (isMobile) return;
  // La fiche suit le viseur : en bas, l'intercalaire suivant ; à droite, la fiche, qui défile.
  await page.keyboard.press("ArrowDown");
  await expect(open("Moteur")).toBeVisible();
  await page.keyboard.press("ArrowRight");
  const panel = page.locator("#fiche");
  await expect(panel).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await expect(open("Moteur")).toBeVisible();
  await expect(panel).toBeFocused();
  await page.keyboard.press("ArrowLeft");
  await expect(menu.getByRole("link", { name: "Moteur" })).toBeFocused();
});

test("le blog vide le dit, et propose la suite", async ({ page }) => {
  await visit(page, "/blog");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Les premiers articles arrivent bientôt.",
  );
  await expect(page.getByRole("link", { name: "S’abonner au flux RSS" })).toHaveAttribute(
    "href",
    "/blog/rss.xml",
  );
  await page.getByRole("main").getByRole("link", { name: "Voir les projets" }).click();
  await expect(page).toHaveURL(/\/projets$/);
});

test("en haut à gauche, le logo ramène à l'accueil", async ({ page }) => {
  for (const [path, name, home] of [
    ["/projets", "CEEXFolio, accueil", /\/$/],
    ["/en/projets", "CEEXFolio, home", /\/en$/],
    ["/page-introuvable", "CEEXFolio, accueil", /\/$/],
  ] as const) {
    await visit(page, path);
    const logo = page.getByRole("banner").getByRole("link", { name, exact: true });
    await expect(logo.locator("svg")).toBeVisible();
    const box = await logo.boundingBox();
    expect(box?.width, path).toBeGreaterThanOrEqual(44);
    expect(box?.height, path).toBeGreaterThanOrEqual(44);
    await logo.click();
    await expect(page).toHaveURL(home);
  }
});

test("une adresse inconnue répond 404 avec un chemin de retour", async ({ page }) => {
  const response = await page.goto("/page-introuvable");
  expect(response?.status()).toBe(404);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Ici, il n’y a que du brouillard.",
  );
  await page.getByRole("link", { name: "Retour à l’accueil" }).click();
  await expect(page).toHaveURL(/\/$/);
});

test.describe("sans JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("le colophon montre toutes ses fiches", async ({ page }) => {
    await page.goto("/colophon");
    for (const name of ["Palette", "Typographie", "Formes", "Pièces", "Moteur", "Scores"]) {
      await expect(page.getByRole("heading", { level: 2, name })).toBeVisible();
    }
  });
});
