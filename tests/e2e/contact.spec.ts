import { expect, test, type Page } from "@playwright/test";

// Les envois restent en mémoire (CONTACT_STORE=memory, voir playwright.config.ts).
// Un parcours par largeur suffit : le thème ne change rien aux formulaires.
test.beforeEach(({}, testInfo) => {
  test.skip(testInfo.project.name.includes("sombre"), "Le thème ne change pas les formulaires.");
});

/** La question affichée dans l'arène ; chaque coup prend une à deux secondes. */
const asks = (page: Page, question: string) =>
  expect(page.getByRole("heading", { level: 2, name: question })).toBeVisible({ timeout: 12_000 });

const strike = (page: Page) => page.getByRole("button", { name: "Frapper", exact: true }).click();

/** Écrit une réponse, puis frappe. */
async function answer(page: Page, question: string, text: string) {
  await asks(page, question);
  await page.getByRole("textbox", { name: question }).fill(text);
  await strike(page);
}

test("le contact mène au combat, ou directement à WhatsApp et à l'email", async ({ page }) => {
  await page.goto("/contact");
  const main = page.getByRole("main");
  await expect(main.getByRole("link", { name: /WhatsApp/ })).toHaveAttribute(
    "href",
    /^https:\/\/wa\.me\/\d+/,
  );
  await expect(main.getByRole("link", { name: /@/ })).toHaveAttribute("href", /^mailto:/);
  await main.getByRole("link", { name: "Affronter le flou" }).click();
  await expect(page).toHaveURL(/\/contact\/parcours$/);
});

test("combat : neuf questions, une réponse vague bloquée, le PDF puis l'envoi", async ({
  page,
  context,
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
  await answer(page, "Qui va l’utiliser ?", "Nos clientes de Dakar, surtout sur téléphone.");
  await answer(page, "Où et comment sera-t-il utilisé ?", "Au marché, sur un téléphone Android.");
  await asks(page, "Y a-t-il des contraintes déjà fixées ?");
  await page.getByRole("button", { name: "Passer", exact: true }).click();
  await asks(page, "Quel budget envisages-tu ?");
  await page.getByRole("button", { name: "De 500 000 à 2 millions FCFA" }).click();
  await asks(page, "Pour quand ?");
  await page.getByRole("button", { name: "D’ici trois mois" }).click();
  await asks(page, "À quoi verras-tu que c’est réussi ?");
  await page.getByRole("button", { name: "Passer", exact: true }).click();
  await answer(page, "Et toi, comment t’appelles-tu ?", "Awa Ndiaye");
  await asks(page, "Presque net");

  // Une correction depuis le récapitulatif ramène au récapitulatif.
  await page.getByRole("button", { name: "Modifier : Pour quand ?" }).click();
  await page.getByRole("button", { name: "Dans le mois" }).click();
  await asks(page, "Presque net");
  await expect(page.locator("dl.brief")).toContainText("Dans le mois");

  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Mon brief en PDF" }).click();
  expect((await download).suggestedFilename()).toBe("brief-ceexfolio-awa-ndiaye.pdf");

  // Le brief part par WhatsApp ; une copie arrive dans les Coulisses au même moment.
  await context.route(/wa\.me/, (route) => route.fulfill({ body: "ok" }));
  const [chat, copy] = await Promise.all([
    context.waitForEvent("page"),
    page.waitForResponse((response) => response.request().method() === "POST"),
    page.getByRole("link", { name: "Envoyer sur WhatsApp" }).click(),
  ]);
  const text = new URL(chat.url()).searchParams.get("text") ?? "";
  expect(text).toContain("Bonjour Cheikh, voici mon projet.");
  expect(text).toContain("Vendre nos tissus en ligne");
  expect(text).toContain("Awa Ndiaye");
  expect(copy.status()).toBeLessThan(400);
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

test("une réponse touchée avant la fin du chargement n'est pas perdue", async ({ page }) => {
  // Les scripts du jeu arrivent en retard, comme sur un réseau lent.
  let release = () => {};
  const late = new Promise<void>((resolve) => (release = resolve));
  await page.route(/\/_next\/static\/.*\.js/, async (route) => {
    await late;
    await route.continue();
  });
  await page.goto("/contact/parcours", { waitUntil: "commit" });
  await page.getByRole("button", { name: /Une application mobile/ }).click();
  release();
  await asks(page, "Que doit faire ce projet");
});

test("sans réseau, le brief reste, et sa copie repart au prochain envoi", async ({
  page,
  context,
}) => {
  await page.addInitScript(() => {
    localStorage.setItem(
      "ceex-brief",
      JSON.stringify({
        answers: {
          projectType: "site",
          goal: "Vendre nos tissus en ligne et livrer 30 commandes par semaine à Dakar.",
          audience: "Nos clientes de Dakar, surtout sur téléphone.",
          context: "Au marché, sur un téléphone Android et une connexion faible.",
          constraints: "Garder notre logo et nos couleurs.",
          budgetRange: "500k-2m",
          deadline: "quarter",
          successCriterion: "Trente commandes par semaine au bout de trois mois.",
          name: "Awa Ndiaye",
        },
        vague: [],
      }),
    );
  });
  await context.route(/wa\.me/, (route) => route.fulfill({ body: "ok" }));
  await page.goto("/contact/parcours");
  const brief = page.locator("dl.brief");
  const send = page.getByRole("link", { name: "Envoyer sur WhatsApp" });
  await expect(brief).toContainText("Vendre nos tissus en ligne");

  await context.setOffline(true);
  const failed = page.waitForEvent("requestfailed", (request) => request.method() === "POST");
  await send.click();
  await failed;
  await expect(brief).toContainText("Awa Ndiaye");

  await context.setOffline(false);
  await page.bringToFront();
  const copy = page.waitForResponse((response) => response.request().method() === "POST");
  await send.click();
  expect((await copy).status()).toBeLessThan(400);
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
});
