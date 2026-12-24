import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { INTRUDER_GITHUB_ID, OWNER_GITHUB_ID, SESSION_COOKIE } from "./support/coulisses-env";
import {
  countDoneRoadmapTasks,
  countSessions,
  createSession,
  resetDatabase,
  seedRequests,
} from "./support/database";

/**
 * Le parcours du propriétaire dans les Coulisses, sur une vraie base PostgreSQL (celle de
 * compose.yaml) : `npm run db:up`, puis `npm run e2e:coulisses`. Joué à 360 px de large,
 * car la Boussole doit rester utilisable au téléphone. Les tests se suivent et partagent
 * la même base : chacun part de ce que le précédent a laissé.
 */
test.describe.configure({ mode: "serial" });

let ownerCookie = "";

test.beforeAll(async () => {
  await resetDatabase();
  await seedRequests();
  ownerCookie = await createSession(OWNER_GITHUB_ID, "Cheikh Diack");
});

async function signIn(page: Page, cookie = ownerCookie) {
  const baseURL = test.info().project.use.baseURL ?? "";
  await page.context().addCookies([{ name: SESSION_COOKIE, value: cookie, url: baseURL }]);
}

test("un autre compte GitHub, même avec une vraie session, ne passe pas", async ({ request }) => {
  const intruder = await createSession(INTRUDER_GITHUB_ID, "Intrus");
  for (const path of ["/coulisses", "/coulisses/demandes", "/%63oulisses/boussole"]) {
    const response = await request.get(path, {
      maxRedirects: 0,
      headers: { cookie: `${SESSION_COOKIE}=${intruder}` },
    });
    expect(response.status(), path).toBe(307);
    expect(response.headers().location).toContain("/connexion");
  }
});

/** La fiche de papier : à droite sur ordinateur, montée du bas au téléphone. */
// La page quittée reste un moment dans le DOM, cachée : seule celle qui se voit compte.
const sheet = (page: Page) => page.locator("aside.parch").filter({ visible: true });

/** Ouvre une ligne du journal, et rend sa fiche. */
async function open(page: Page, title: string) {
  await page.locator(".jq", { hasText: title }).click();
  const paper = sheet(page);
  await expect(paper.getByRole("heading", { level: 3, name: title })).toBeVisible();
  return paper;
}

/** Referme la fiche du téléphone, pour retrouver la liste. */
const closeSheet = (page: Page) => page.getByRole("button", { name: "Fermer la fiche" }).click();

test("le tableau de bord montre la partie et ce qui attend", async ({ page }) => {
  await signIn(page);
  await page.goto("/coulisses");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Tableau de bord");
  const main = page.getByRole("main");
  await expect(main.getByText("0/12 étapes")).toBeVisible();
  await expect(main.locator(".lire-c li", { hasText: "Demandes" })).toContainText("1 nouvelle");
  await expect(main.getByText("Ta partie est vide")).toBeVisible();
  await expect(main.getByRole("link", { name: /^Répondre\s: Awa Ndiaye/ })).toBeVisible();
  // Le niveau du héros et les demandes nouvelles se lisent sur toutes les pages.
  await expect(page.getByRole("link", { name: /niveau\s*1\s*0 \/ 150 XP/ })).toBeVisible();
  await expect(page.getByRole("navigation", { name: "Coulisses" })).toContainText("Demandes1");
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", "noindex, nofollow");
});

test("la feuille de route garde ses étapes faites", async ({ page }) => {
  await signIn(page);
  await page.goto("/coulisses/cheikh-2-0");
  await expect(page.locator(".jq")).toHaveCount(12);
  for (const [index, count] of [1, 2].entries()) {
    await page.locator(".jq.dispo").first().click();
    await sheet(page).getByRole("button", { name: "Étape faite" }).click();
    await expect(page.locator(".jq.fait")).toHaveCount(count);
    await closeSheet(page);
    expect(index).toBeLessThan(2);
  }
  await expect.poll(countDoneRoadmapTasks).toBe(2);
  await page.reload();
  await expect(page.locator(".jq.fait")).toHaveCount(2);
});

test("une fiche passe le sas, part en PDF, puis au parking de la Boussole", async ({ page }) => {
  await signIn(page);
  await page.goto("/coulisses/cheikh-2-0?partie=cadrer");
  const fields: Array<[string, string]> = [
    ["Quoi", "L'écran de saisie de la ponte, par bâtiment"],
    ["Pourquoi", "Tout est noté sur papier"],
    ["Pour qui", "Le gérant de la Ferme Jambar"],
    ["Où et dans quel contexte", "Au poulailler, sur Android, sans réseau"],
    ["Contraintes", "Expo, hors ligne"],
    ["C'est réussi si…", "Le gérant l'utilise seul 7 jours de suite"],
  ];
  for (const [label, value] of fields) {
    await page.getByLabel(label, { exact: true }).fill(value);
  }
  await expect(sheet(page).getByText("Clarté 6/6")).toBeVisible();
  await expect(sheet(page).locator("pre")).toContainText("Au poulailler");

  await page.getByRole("button", { name: "2. Le sas" }).click();
  await page.getByLabel("Nom de l'idée").fill("Saisie de la ponte");
  const questions = page.locator(".sas [role=group]");
  await questions.nth(0).getByRole("button", { name: "Non" }).click();
  for (const index of [1, 2, 3]) {
    await questions.nth(index).getByRole("button", { name: "Oui" }).click();
  }
  await expect(sheet(page).getByText("Parking", { exact: true })).toBeVisible();

  await page.getByRole("button", { name: "1. Le prompt" }).click();
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("button", { name: "Exporter le PDF" }).click(),
  ]);
  expect(download.suggestedFilename()).toMatch(
    /^cadrage-\d{4}-\d{2}-\d{2}-l-ecran-de-saisie-de\.pdf$/,
  );

  await page.goto("/coulisses/cheikh-2-0?partie=fiches");
  await expect(page.locator(".jq")).toHaveCount(1);
  const paper = await open(page, "Saisie de la ponte");
  await paper.getByRole("button", { name: "Garer dans la Boussole" }).click();
  await paper.getByRole("link", { name: "Ouvrir le projet" }).click();
  await expect(page).toHaveURL(/\/coulisses\/boussole\/projets\?voir=/);
  await expect(sheet(page)).toContainText("Sorti du parking de Cheikh 2.0");
});

test("les carnets rangent rêves et projets, avec un seul projet actif", async ({ page }) => {
  await signIn(page);
  await page.goto("/coulisses/boussole/reves");
  await page.locator(".jr-outils").getByRole("button", { name: "Ajouter un rêve" }).click();
  const dreamForm = page.getByRole("dialog", { name: "Ajouter un rêve" });
  await dreamForm.getByLabel("Le rêve, en une phrase").fill("Une agence produit à Dakar");
  await dreamForm.getByLabel("Les jalons, un par ligne").fill("Premier client\nDeuxième client");
  await dreamForm.getByRole("button", { name: "Ajouter le rêve" }).click();
  await expect(dreamForm).toBeHidden();
  const dream = await open(page, "Une agence produit à Dakar");
  await expect(dream).toContainText("0/2 jalons");
  await dream.getByRole("button", { name: "Premier client" }).click();
  await expect(dream).toContainText("1/2 jalons");

  await page.goto("/coulisses/boussole/projets");
  await page.locator(".jr-outils").getByRole("button", { name: "Ajouter une idée" }).click();
  const form = page.getByRole("dialog", { name: "Ajouter une idée" });
  await form.getByLabel("Nom du projet").fill("Atelier, website builder");
  await form.getByLabel("Statut").selectOption("IN_PROGRESS");
  await form.getByLabel("Rêve relié").selectOption({ label: "Une agence produit à Dakar" });
  await form.getByRole("checkbox", { name: "Planifier" }).check();
  await form.getByLabel(/^Planifier\s:\scomment/).fill("Le MVP en six semaines");
  await form.getByLabel(/^Faisabilité technique/).selectOption("8");
  await form.getByLabel("Impact sociétal potentiel").selectOption("9");
  await form.getByLabel(/^Potentiel de revenu/).selectOption("8");
  await form.getByRole("button", { name: "Ajouter le projet" }).click();
  await expect(form).toBeHidden();

  // « En cours » passe devant l'idée garée, dans « À explorer ».
  await expect(page.locator(".jq .n")).toHaveText([
    "Atelier, website builder",
    "Saisie de la ponte",
  ]);
  const atelier = await open(page, "Atelier, website builder");
  await expect(atelier.locator(".gain-l")).toContainText("8,3");
  await expect(atelier).toContainText(/Rêve\s: Une agence produit à Dakar/);
  await expect(atelier).toContainText("Le MVP en six semaines");
  await atelier.getByRole("button", { name: "En faire le projet actif" }).click();
  await expect(atelier.getByText("Projet actif", { exact: true })).toBeVisible();
  await closeSheet(page);
  const parked = await open(page, "Saisie de la ponte");
  await parked.getByRole("button", { name: "En faire le projet actif" }).click();
  await expect(parked.getByText("Projet actif", { exact: true })).toBeVisible();
  await expect(page.locator(".jq .mq.boss")).toHaveCount(1);

  await page.goto("/coulisses/boussole/projets?filtre=high");
  await expect(page.locator(".jq")).toHaveCount(1);
  await page.goto("/coulisses");
  await expect(page.locator(".lire-c li", { hasText: "Projet actif" })).toContainText(
    "Saisie de la ponte",
  );
  await expect(page.getByRole("main").getByText("2/12 étapes")).toBeVisible();
});

test("une tâche s'écrit, se termine, se modifie et se supprime", async ({ page }) => {
  await signIn(page);
  await page.goto("/coulisses/boussole/taches");
  await page.locator(".jr-outils").getByRole("button", { name: "Nouvelle tâche" }).click();
  const form = page.getByRole("dialog", { name: "Nouvelle tâche" });
  await form.getByLabel("Intitulé").fill("Appeler le designer");
  await form.getByLabel("Projet", { exact: true }).fill("SEETALMA");
  await form.getByRole("button", { name: "Ajouter la tâche" }).click();
  await expect(form).toBeHidden();
  await expect(page.locator(".toast")).toHaveText("Enregistré.");

  let paper = await open(page, "Appeler le designer");
  await paper.getByRole("button", { name: "Modifier" }).click();
  const edit = page.getByRole("dialog", { name: "Appeler le designer" });
  await edit.getByLabel("Intitulé").fill("Appeler la designer");
  await edit.getByRole("button", { name: "Enregistrer", exact: true }).click();
  await expect(edit).toBeHidden();
  await expect(paper.getByRole("heading", { level: 3 })).toHaveText("Appeler la designer");
  await paper.getByRole("button", { name: "Tâche faite" }).click();
  await expect(page.locator(".jq")).toHaveCount(0);

  await page.goto("/coulisses/boussole/taches?filtre=done");
  paper = await open(page, "Appeler la designer");
  await paper.getByRole("button", { name: "Supprimer" }).click();
  const question = page.getByRole("dialog", { name: "Appeler la designer" });
  await question.getByRole("button", { name: "Supprimer" }).click();
  await expect(question).toBeHidden();
  await expect(page.locator(".jq")).toHaveCount(0);
});

test("sans réseau, un formulaire garde ce qui est écrit", async ({ page, context }) => {
  await signIn(page);
  await page.goto("/coulisses/boussole/publications?vue=idees");
  await page.locator(".jr-outils").getByRole("button", { name: "Nouveau post" }).click();
  const form = page.getByRole("dialog", { name: "Nouveau post" });
  await form.getByLabel("Sujet").fill("Pourquoi j'ai choisi Prisma");
  await form.getByLabel("Thème").selectOption("LEARN");
  await context.setOffline(true);
  await form.getByRole("button", { name: "Ajouter le post" }).click();
  await expect(form.getByRole("alert")).toContainText("Rien n’est perdu");
  await expect(form.getByLabel("Sujet")).toHaveValue("Pourquoi j'ai choisi Prisma");
  await expect(form.getByLabel("Thème")).toHaveValue("LEARN");

  await context.setOffline(false);
  await form.getByRole("button", { name: "Ajouter le post" }).click();
  await expect(form).toBeHidden();
  await expect(page.locator(".jq", { hasText: "Pourquoi j'ai choisi Prisma" })).toBeVisible();
  // Le calendrier propose un thème pour chaque semaine libre, et la stratégie est prête.
  await page.goto("/coulisses/boussole/publications");
  await expect(page.locator(".jq", { hasText: "Semaine libre" }).first()).toBeVisible();
  await page.goto("/coulisses/boussole/publications?vue=strategie");
  await expect(page.locator(".jq").first()).toBeVisible();
});

test("le plan à 30 jours se coche, et l'export de l'artefact s'importe", async ({ page }) => {
  await signIn(page);
  await page.goto("/coulisses/boussole/plans");
  await page.locator(".jq").first().click();
  await sheet(page).getByRole("button", { name: "C’est fait" }).click();
  await expect(sheet(page).getByRole("button", { name: "Rouvrir" })).toBeVisible();
  await expect(page.locator(".jq.fait")).toHaveCount(1);

  const exported = {
    projects: [{ id: "proj_e2e", name: "Projet importé", status: "En cours", feasibility: 7 }],
    tasks: [{ id: "task_e2e", title: "Tâche importée", status: "À faire", horizon: "Court terme" }],
    posts: [{ id: "post_e2e", title: "Post importé", pillar: "fintech", status: "Idée" }],
  };
  await page.goto("/coulisses/boussole/reves");
  await page.getByRole("button", { name: "Importer", exact: true }).click();
  const panel = page.getByRole("dialog", { name: /^Importer/ });
  // Rejouer l'import met à jour, sans doublon.
  for (let turn = 0; turn < 2; turn++) {
    await panel.getByLabel("Fichier JSON").setInputFiles({
      name: "boussole.json",
      mimeType: "application/json",
      buffer: Buffer.from(JSON.stringify(exported)),
    });
    await panel.getByRole("button", { name: "Importer", exact: true }).click();
    await expect(panel.getByRole("status")).toHaveText(/^Importé\s: 1 projets, 1 tâches, 1 posts/);
  }
  await page.goto("/coulisses/boussole/projets");
  await expect(page.locator(".jq", { hasText: "Projet importé" })).toHaveCount(1);
});

test("une demande avance dans son cycle", async ({ page }) => {
  await signIn(page);
  await page.goto("/coulisses/demandes");
  const request = await open(page, "Awa Ndiaye");
  await expect(request.getByRole("link", { name: /^Email/ })).toHaveAttribute(
    "href",
    "mailto:awa@example.test",
  );
  await request.getByRole("button", { name: "Qualifier" }).click();
  await expect(request.locator(".puce").first()).toHaveText("Qualifiée");
  await request.getByRole("button", { name: "Statut" }).click();
  const panel = page.getByRole("dialog", { name: "Awa Ndiaye" });
  await panel.getByLabel("Statut de la demande").selectOption("LOST");
  await panel.getByRole("button", { name: "Mettre à jour" }).click();
  await expect(panel).toBeHidden();
  await expect(request.locator(".puce").first()).toHaveText("Perdue");

  await page.goto("/coulisses/demandes?statut=NEW");
  await expect(page.getByText("Aucune demande avec ce statut.")).toBeVisible();
});

test("tout se fait au clavier : postes, lignes, fiche, panneau, aide", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await signIn(page);
  await page.goto("/coulisses");
  await expect(page.locator(".cmd-l")).toContainText("Se déplacer");
  await page.keyboard.press("3");
  await expect(page).toHaveURL(/\/coulisses\/cheikh-2-0$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Cheikh 2.0");

  const rows = page.locator(".jq").filter({ visible: true });
  await page.keyboard.press("ArrowDown");
  await expect(rows.first()).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await expect(rows.nth(1)).toBeFocused();
  await expect(rows.nth(1)).toHaveAttribute("aria-current", "true");
  await expect(page.locator(".cible")).toHaveClass(/on/);
  // Entrée passe de la ligne à l'action de sa fiche.
  await page.keyboard.press("Enter");
  await expect(sheet(page).locator(".pied-p button").first()).toBeFocused();

  await page.keyboard.press("?");
  const help = page.getByRole("dialog", { name: "Jouer au clavier" });
  await expect(help).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(help).toBeHidden();

  await page.keyboard.press("4");
  await expect(page).toHaveURL(/\/coulisses\/boussole\/projets$/);
  await page.keyboard.press("n");
  const form = page.getByRole("dialog", { name: "Ajouter une idée" });
  await expect(form.getByLabel("Nom du projet")).toBeFocused();
  await page.keyboard.type("Projet au clavier");
  await page.keyboard.press("Control+Enter");
  await expect(form).toBeHidden();
  await expect(page.locator(".jq", { hasText: "Projet au clavier" })).toBeVisible();
  await page.keyboard.press("/");
  await page.keyboard.type("clavier");
  await expect(rows).toHaveCount(1);
});

const PAGES = [
  "/coulisses",
  "/coulisses/demandes",
  "/coulisses/cheikh-2-0",
  "/coulisses/cheikh-2-0?partie=cadrer",
  "/coulisses/cheikh-2-0?partie=fiches",
  "/coulisses/cheikh-2-0?partie=boucle",
  "/coulisses/cheikh-2-0?partie=bugs",
  "/coulisses/boussole/projets",
  "/coulisses/boussole/reves",
  "/coulisses/boussole/taches",
  "/coulisses/boussole/publications",
  "/coulisses/boussole/publications?vue=strategie",
  "/coulisses/boussole/agenda",
  "/coulisses/boussole/forces",
  "/coulisses/boussole/faiblesses",
  "/coulisses/boussole/plans",
];

async function audit(page: Page, label: string) {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect.soft(overflow, label).toBeLessThanOrEqual(0);
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  const violations = results.violations.map(
    ({ id, nodes }) => `${id} : ${nodes.map((node) => node.target.join(" ")).join(" | ")}`,
  );
  expect.soft(violations, label).toEqual([]);
}

test("les pages restent lisibles et accessibles à 360 et 1 440 px", async ({ page }) => {
  // Trente-deux pages passées au crible : bien plus long qu'un test ordinaire.
  test.slow();
  await page.emulateMedia({ reducedMotion: "reduce" });
  await signIn(page);
  for (const width of [360, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    for (const path of PAGES) {
      await page.goto(path);
      await audit(page, `${path} à ${width} px`);
      // La fiche du téléphone et le panneau de modification comptent aussi.
      const row = page.locator(".jq").first();
      if (width === 360 && (await row.count())) {
        await row.click();
        await audit(page, `${path} à ${width} px, fiche ouverte`);
      }
      const edit = page.locator(".pied-p").getByRole("button", { name: "Modifier" });
      if (await edit.count()) {
        await edit.click();
        await audit(page, `${path} à ${width} px, panneau ouvert`);
      }
    }
  }
});

test("à plus de dix mille XP, le compteur tient encore dans la barre du téléphone", async ({
  page,
}) => {
  await signIn(page);
  for (const path of ["/coulisses", "/coulisses/boussole"]) {
    await page.goto(path);
    const counter = page.locator(".rang .xp small");
    await expect(counter).toContainText("XP");
    await counter.evaluate((node) => {
      node.innerHTML = "<em>13\u202f750</em> / 14\u202f350 XP";
    });
    const right = await counter.evaluate((node) => node.getBoundingClientRect().right);
    expect(right, path).toBeLessThanOrEqual(page.viewportSize()!.width - 15);
    expect(await page.evaluate(() => document.documentElement.scrollWidth), path).toBe(360);
  }
});

test("la déconnexion ferme la session en base", async ({ page }) => {
  await signIn(page);
  await page.goto("/coulisses");
  // Au téléphone, le bouton est au bas du tableau de bord ; sur ordinateur, dans l'en-tête.
  await page.getByRole("button", { name: "Se déconnecter" }).filter({ visible: true }).click();
  await expect(page).toHaveURL(/\/connexion$/);
  expect(await countSessions(OWNER_GITHUB_ID)).toBe(0);
  await page.goto("/coulisses");
  await expect(page).toHaveURL(/\/connexion$/);
});
