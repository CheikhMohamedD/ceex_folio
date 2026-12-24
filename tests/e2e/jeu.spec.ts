import { expect, test, type Page } from "@playwright/test";

const phone = (project: string) => project.startsWith("360");

test.beforeEach(({}, testInfo) => {
  test.skip(testInfo.project.name.includes("sombre"), "Le thème ne change pas le jeu.");
});

/** Passe l'écran de chargement et la présentation, comme un visiteur qui revient. */
async function known(page: Page) {
  await page.addInitScript(() => {
    sessionStorage.setItem("ceex-charge", "1");
    localStorage.setItem("ceex-connu", "true");
  });
}

test.describe("première visite", () => {
  test("le chargement, puis Cheikh se présente et retient le prénom", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator(".charge")).toBeVisible();
    await expect(page.getByText("Appuie pour commencer")).toBeVisible({ timeout: 20_000 });
    await page.keyboard.press("Enter");
    const talk = page.getByRole("dialog", { name: "Cheikh te parle" });
    await expect(talk).toBeVisible();
    const field = talk.getByLabel("Ton prénom");
    for (let line = 0; line < 12 && !(await field.isVisible()); line++) {
      await page.keyboard.press("Enter");
      await page.waitForTimeout(250);
    }
    await field.fill("Awa");
    await talk.getByRole("button", { name: "C’est moi" }).click();
    await expect(talk.getByText(/Enchanté, Awa/).first()).toBeVisible();
    await talk.getByRole("button", { name: "J’ai un projet" }).click();
    await expect(page).toHaveURL(/\/contact\/parcours$/);
    // Une seule présentation : au rechargement, le site s'ouvre tout de suite.
    await page.goto("/");
    await expect(page.locator(".charge")).toBeHidden();
    await expect(talk).toBeHidden();
  });

  test("avec « réduire les animations », le chargement ne bouge pas et s'ouvre d'un geste", async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    await expect(page.getByText("Appuie pour commencer")).toBeVisible({ timeout: 20_000 });
    const moving = await page.evaluate(
      () =>
        document.getAnimations().filter((animation) => animation.playState === "running").length,
    );
    expect(moving).toBe(0);
    await page.keyboard.press("Enter");
    await expect(page.locator(".charge")).toBeHidden();
  });
});

test.describe("visiteur qui revient", () => {
  test.beforeEach(async ({ page }) => known(page));

  test("la roue mène à un métier, et de métier en métier", async ({ page }, testInfo) => {
    await page.goto("/");
    const wheel = page.getByRole("navigation", { name: "Les sept métiers" });
    await expect(wheel.getByRole("link")).toHaveCount(7);
    if (phone(testInfo.project.name)) {
      // Au doigt, un métier de côté vient d'abord au centre, puis sa fiche s'ouvre.
      await wheel.getByRole("link", { name: "Motion design" }).tap();
      await expect(page.getByRole("heading", { level: 2, name: "Motion design" })).toBeVisible();
      await page.getByRole("link", { name: "Voir ce métier" }).tap();
    } else {
      await wheel.getByRole("link", { name: "Motion design" }).hover();
      await expect(page.getByRole("heading", { level: 2, name: "Motion design" })).toBeVisible();
      await wheel.getByRole("link", { name: "Motion design" }).click();
    }
    await expect(page).toHaveURL(/\/metiers\/motion-design$/);
    await expect(page.getByRole("heading", { level: 1, name: "Motion design" })).toBeVisible();
    await page.keyboard.press("ArrowRight");
    await expect(page).toHaveURL(/\/metiers\/graphic-design$/);
    await page.keyboard.press("Escape");
    await expect(page).toHaveURL(/\/$/);
  });

  test("sur une fenêtre basse, le dernier dossier du classeur reste à portée", async ({ page }) => {
    const { width } = page.viewportSize()!;
    await page.setViewportSize({ width, height: 500 });
    await page.goto("/projets");
    const last = page.locator(".pile .dos").last();
    await last.focus();
    await expect(last.locator(".ong")).toBeInViewport({ ratio: 1 });
    await expect(last).toBeFocused();
  });

  test("le classeur ouvre un dossier, qui se feuillette et se referme", async ({ page }) => {
    await page.goto("/projets");
    await page.getByRole("link", { name: /TTC ERP/ }).click({
      position: { x: 60, y: 10 },
    });
    await expect(page).toHaveURL(/\/projets\/ttc-erp$/);
    await expect(page.getByRole("heading", { level: 1, name: "TTC ERP" })).toBeVisible();
    await page.keyboard.press("ArrowRight");
    await expect(page).toHaveURL(/\/projets\/ferme-jambar$/);
    await page.keyboard.press("Escape");
    await expect(page).toHaveURL(/\/projets$/);
  });

  test("les touches 1, 2, 3 changent d'écran ; J et S changent le jour et le son", async ({
    page,
  }, testInfo) => {
    test.skip(phone(testInfo.project.name), "Commandes du clavier.");
    await page.goto("/");
    await page.waitForLoadState("networkidle");
    await page.keyboard.press("2");
    await expect(page).toHaveURL(/\/projets$/);
    await page.keyboard.press("3");
    await expect(page).toHaveURL(/\/contact$/);
    await page.keyboard.press("j");
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    await page.keyboard.press("s");
    await expect(page.getByRole("button", { name: "Activer le son" })).toBeVisible();
    await page.keyboard.press("1");
    await expect(page).toHaveURL(/\/$/);
  });

  test("un glissé du doigt passe à l'écran suivant", async ({ page }, testInfo) => {
    test.skip(!phone(testInfo.project.name), "Geste du doigt.");
    await page.goto("/projets");
    await page.waitForLoadState("networkidle");
    const cdp = await page.context().newCDPSession(page);
    const at = (x: number) => [{ x, y: 80 }];
    await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: at(320) });
    for (let x = 300; x >= 40; x -= 20) {
      await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: at(x) });
      await page.waitForTimeout(16);
    }
    await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    await expect(page).toHaveURL(/\/contact$/);
  });

  test("les anciennes adresses de Seetalma mènent à Seetkofii", async ({ page }) => {
    await page.goto("/projets/seetalma");
    await expect(page).toHaveURL(/\/projets\/seetkofii$/);
  });
});

test.describe("sans JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("tout le contenu est lisible", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator(".charge")).toBeHidden();
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await page.getByRole("link", { name: "Full-stack" }).first().click();
    await expect(page.getByRole("heading", { level: 1, name: "Full-stack" })).toBeVisible();
    await page.goto("/projets/seetkofii");
    await expect(page.getByRole("heading", { level: 2, name: "La fiche" })).toBeVisible();
  });
});
