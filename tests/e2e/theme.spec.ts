import { expect, test, type Page } from "@playwright/test";

const GROUND = { light: "rgb(240, 225, 195)", dark: "rgb(20, 34, 58)" } as const;

const background = (page: Page) =>
  page.evaluate(() => getComputedStyle(document.body).backgroundColor);

test("le thème suit le système tant que rien n'est choisi", async ({ page }, testInfo) => {
  await page.goto("/services");
  const scheme = testInfo.project.use.colorScheme === "dark" ? "dark" : "light";
  await expect(page.locator("html")).toHaveAttribute("data-theme", scheme);
  expect(await background(page)).toBe(GROUND[scheme]);
});

test("le bouton passe du jour à la nuit, et le choix tient au rechargement", async ({
  page,
}, testInfo) => {
  await page.goto("/services");
  const html = page.locator("html");
  const start = testInfo.project.use.colorScheme === "dark" ? "dark" : "light";
  const other = start === "dark" ? "light" : "dark";
  const names = { light: "Passer au jour", dark: "Passer à la nuit" };

  await page.getByRole("button", { name: names[other] }).click();
  await expect(html).toHaveAttribute("data-theme", other);
  expect(await background(page)).toBe(GROUND[other]);

  // Le script inline applique le choix avant le premier affichage : pas de flash.
  await page.reload();
  await expect(html).toHaveAttribute("data-theme", other);
  expect(await background(page)).toBe(GROUND[other]);

  await page.getByRole("button", { name: names[start] }).click();
  await expect(html).toHaveAttribute("data-theme", start);
});

test.describe("sans JavaScript", () => {
  test.use({ javaScriptEnabled: false });
  test("le site reste de nuit, lisible", async ({ page }) => {
    await page.goto("/services");
    expect(await background(page)).toBe(GROUND.dark);
  });
});
