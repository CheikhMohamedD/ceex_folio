import { expect, test, type Page } from "@playwright/test";

// Les envois restent en mémoire (CONTACT_STORE=memory, voir playwright.config.ts).
// Un parcours par largeur suffit : le thème ne change rien aux formulaires.
test.beforeEach(({}, testInfo) => {
  test.skip(testInfo.project.name.includes("sombre"), "Le thème ne change pas les formulaires.");
});

function directForm(page: Page) {
  return page
    .locator("form")
    .filter({ has: page.getByRole("button", { name: "Envoyer mon message" }) });
}

/** La question affichée dans l'arène ; chaque coup prend une à deux secondes. */
const asks = (page: Page, question: string) =>
  expect(page.getByRole("heading", { level: 2, name: question })).toBeVisible({ timeout: 12_000 });

const strike = (page: Page) => page.getByRole("button", { name: "Frapper", exact: true }).click();

test("message direct : les erreurs s'affichent, puis la demande part", async ({ page }) => {
  await page.goto("/contact");
  await page.getByText("Écrire un message").click();
  const form = directForm(page);
  await form.getByRole("button", { name: "Envoyer mon message" }).click();

  await expect(form.getByText("Ce champ est à remplir.").first()).toBeVisible();
  await expect(form.getByText("Indique un email ou un numéro WhatsApp")).toBeVisible();
  await expect(form.getByLabel("Ton nom")).toBeFocused();
  await expect(form.getByLabel("Ton nom")).toHaveAttribute("aria-invalid", "true");

  await form.getByLabel("Ton nom").fill("Awa Ndiaye");
  await form.getByLabel("Email").fill("awa@example.sn");
  await form.getByLabel("Ton message").fill("Bonjour, je voudrais un site pour ma boutique.");
  await form.getByRole("button", { name: "Envoyer mon message" }).click();

  await expect(page).toHaveURL(/\/contact\/merci$/);
  await expect(
    page.getByRole("heading", { level: 1, name: "Ta demande est bien arrivée." }),
  ).toBeVisible();
});

test("combat : neuf questions, une réponse vague bloquée, l'envoi puis le brief PDF", async ({
  page,
}) => {
  test.setTimeout(120_000);
  await page.goto("/contact/parcours");
  await asks(page, "Quel est ton projet ?");
  await page.getByRole("button", { name: /Un site web ou un outil de gestion/ }).click();

  // Trop vague : le flou riposte, la question reste. « Continuer quand même » apparaît.
  await asks(page, "Que doit faire ce projet");
  await page.getByRole("textbox", { name: "Que doit faire ce projet" }).fill("un site");
  await strike(page);
  await expect(page.getByText("Ça ne me fait même pas mal.")).toBeVisible({ timeout: 12_000 });
  await expect(page.getByRole("button", { name: "Continuer quand même" })).toBeVisible();

  await page
    .getByRole("textbox", { name: "Que doit faire ce projet" })
    .fill("Vendre nos tissus en ligne et livrer 30 commandes par semaine à Dakar.");
  await strike(page);
  await asks(page, "Qui va l’utiliser ?");
  await page
    .getByRole("textbox", { name: "Qui va l’utiliser ?" })
    .fill("Nos clientes de Dakar, surtout sur téléphone.");
  await strike(page);
  await asks(page, "Où et comment sera-t-il utilisé ?");
  await page.getByRole("button", { name: "Passer", exact: true }).click();
  await asks(page, "Y a-t-il des contraintes déjà fixées ?");
  await page.getByRole("button", { name: "Passer", exact: true }).click();
  await asks(page, "Quel budget envisages-tu ?");
  await page.getByRole("button", { name: "De 500 000 à 2 millions FCFA" }).click();
  await asks(page, "Pour quand ?");
  await page.getByRole("button", { name: "D’ici trois mois" }).click();
  await asks(page, "À quoi verras-tu que c’est réussi ?");
  await page.getByRole("button", { name: "Passer", exact: true }).click();

  await asks(page, "Et toi, comment te joindre ?");
  await strike(page);
  await expect(page.getByText("Ce champ est à remplir.")).toBeVisible();
  // On écrit pendant la riposte du flou : rien de ce qu'on tape n'est perdu.
  await page.getByLabel("Ton nom").fill("Awa Ndiaye");
  await page.getByLabel("WhatsApp").fill("+221 77 123 45 67");
  await strike(page);
  await asks(page, "Presque net");

  // Une correction depuis le récapitulatif ramène au récapitulatif.
  await page.getByRole("button", { name: "Modifier : Pour quand ?" }).click();
  await page.getByRole("button", { name: "Dans le mois" }).click();
  await asks(page, "Presque net");
  await expect(page.locator("dl.brief")).toContainText("Dans le mois");

  await page.getByRole("button", { name: "Envoyer à Cheikh" }).click();
  await asks(page, "C’est parti.");

  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Mon brief en PDF" }).click();
  expect((await download).suggestedFilename()).toBe("brief-ceexfolio-awa-ndiaye.pdf");
});

test("le combat garde les réponses au rechargement, et Échap ramène au contact", async ({
  page,
}) => {
  await page.goto("/contact/parcours");
  await page.getByRole("button", { name: /Une application mobile/ }).click();
  await asks(page, "Que doit faire ce projet");
  await page.reload();
  await asks(page, "Que doit faire ce projet");
  await page.getByRole("button", { name: "Retour", exact: true }).click();
  await expect(page.getByRole("button", { name: /Une application mobile/ })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await page.keyboard.press("Escape");
  await expect(page).toHaveURL(/\/contact$/);
  await expect(page.getByRole("link", { name: "Reprendre le combat" })).toBeVisible();
});

test("sans réseau, le message direct reste en place et le dit", async ({ page, context }) => {
  await page.goto("/contact");
  await page.getByText("Écrire un message").click();
  const form = directForm(page);
  await form.getByLabel("Ton nom").fill("Awa Ndiaye");
  await form.getByLabel("WhatsApp").fill("+221 77 123 45 67");
  await form.getByLabel("Ton message").fill("Bonjour, une application pour ma ferme.");
  await page.waitForLoadState("networkidle");
  await context.setOffline(true);
  await form.getByRole("button", { name: "Envoyer mon message" }).click();
  await expect(form.getByRole("alert")).toContainText("La connexion a lâché avant l’envoi.");
  await expect(form.getByLabel("Ton message")).toHaveValue(
    "Bonjour, une application pour ma ferme.",
  );

  await context.setOffline(false);
  await form.getByRole("button", { name: "Envoyer mon message" }).click();
  await expect(page).toHaveURL(/\/contact\/merci$/);
});

test("un dossier du classeur choisit déjà le type de projet", async ({ page }) => {
  await page.goto("/contact/parcours?projet=mobile");
  await asks(page, "Que doit faire ce projet");
});

test("la version anglaise du combat", async ({ page }) => {
  await page.goto("/en/contact/parcours");
  await expect(page.getByText("Question 1 of 9")).toBeVisible();
  await expect(
    page.getByRole("heading", { level: 2, name: "What is your project?" }),
  ).toBeVisible();
});

test.describe("sans JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  // Playwright coupe les scripts sans rendre les <noscript> : le HTML servi fait foi.
  test("le parcours sert ses neuf questions sur une page", async ({ request }) => {
    const html = await (await request.get("/contact/parcours")).text();
    const plain = /<noscript>([\s\S]*?)<\/noscript>/.exec(html.slice(html.indexOf("<main")))?.[1];
    expect(plain).toContain("neuf questions");
    expect(plain?.match(/<fieldset/g)?.length).toBeGreaterThanOrEqual(4);
    expect(plain).toContain("Envoyer à Cheikh");
  });

  test("le message direct part vers la page de remerciement", async ({ page }) => {
    await page.goto("/contact");
    await page.getByText("Écrire un message").click();
    const form = directForm(page);
    await form.getByLabel("Ton nom").fill("Awa Ndiaye");
    await form.getByLabel("WhatsApp").fill("+221 77 123 45 67");
    await form.getByLabel("Ton message").fill("Bonjour, une application pour ma ferme.");
    await form.getByRole("button", { name: "Envoyer mon message" }).click();
    await expect(page).toHaveURL(/\/contact\/merci$/);
  });
});
