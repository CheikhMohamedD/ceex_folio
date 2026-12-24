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

test("le tableau de bord réunit les trois indicateurs", async ({ page }) => {
  await signIn(page);
  await page.goto("/coulisses");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Tableau de bord");
  const main = page.getByRole("main");
  // La valeur de la carte, puis la même phrase sous la barre de progression.
  await expect(main.getByText("0 / 12 tâches", { exact: true }).first()).toBeVisible();
  await expect(main.getByText("1 nouvelle", { exact: true })).toBeVisible();
  await expect(main.getByText("Aucun projet actif", { exact: true })).toBeVisible();
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", "noindex, nofollow");
});

test("la feuille de route garde ses cases cochées", async ({ page }) => {
  await signIn(page);
  await page.goto("/coulisses/cheikh-2-0");
  const boxes = page.locator("#roadmap input[type=checkbox]");
  await expect(boxes).toHaveCount(12);
  await boxes.nth(0).check();
  await boxes.nth(1).check();
  await expect(page.locator("#roadmap").getByText("2 / 12 tâches")).toBeVisible();
  // Next.js envoie les actions une à une : la seconde attend dans le navigateur que la
  // première revienne. On attend donc la base avant de recharger, sinon le rechargement
  // annule l'action encore en file.
  await expect.poll(countDoneRoadmapTasks).toBe(2);
  await page.reload();
  await expect(page.locator("#roadmap input[type=checkbox]:checked")).toHaveCount(2);
});

test("une fiche passe le sas, part en PDF, puis au parking de la Boussole", async ({ page }) => {
  await signIn(page);
  await page.goto("/coulisses/cheikh-2-0");
  const exportButton = page.getByRole("button", { name: "Enregistrer et exporter le PDF" });
  await expect(exportButton).toBeDisabled();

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
  await expect(page.locator("#prompt").getByText("Clarté 6/6")).toBeVisible();

  await page.getByLabel("Nom de l'idée").fill("Saisie de la ponte");
  const questions = page.locator("#sas [role=group]");
  await questions.nth(0).getByRole("button", { name: "Non" }).click();
  for (const index of [1, 2, 3]) {
    await questions.nth(index).getByRole("button", { name: "Oui" }).click();
  }
  await expect(page.locator("#sas").getByText("Parking · Saisie de la ponte")).toBeVisible();

  const [download] = await Promise.all([page.waitForEvent("download"), exportButton.click()]);
  expect(download.suggestedFilename()).toMatch(
    /^cadrage-\d{4}-\d{2}-\d{2}-l-ecran-de-saisie-de\.pdf$/,
  );

  const history = page.locator("#historique");
  await expect(history.getByRole("article")).toHaveCount(1);
  await expect(history.getByRole("heading", { name: "Saisie de la ponte" })).toBeVisible();
  await history.getByRole("button", { name: "Garer dans la Boussole" }).click();
  await expect(history.getByRole("link", { name: "Dans la Boussole" })).toBeVisible();
});

test("la Boussole range rêves et projets, avec un seul projet actif", async ({ page }) => {
  await signIn(page);
  await page.goto("/coulisses/boussole/reves");

  // L'idée garée depuis Cheikh 2.0 est déjà dans la boîte, notée 5/10.
  const projects = page.locator("#projets > ol > li");
  await expect(projects).toHaveCount(1);
  await expect(projects.first()).toContainText("Sorti du parking de Cheikh 2.0");

  const dreams = page.locator("#reves");
  await dreams.getByText("Ajouter un rêve").click();
  await dreams.getByLabel("Le rêve, en une phrase").fill("Une agence produit à Dakar");
  await dreams.getByLabel(/^Les jalons, un par ligne/).fill("Premier client\nDeuxième client");
  await dreams.getByRole("button", { name: "Ajouter le rêve" }).click();
  const dream = dreams.getByRole("article");
  await expect(dream).toHaveCount(1);
  await expect(dream.getByText("0/2 jalons")).toBeVisible();
  await dream.getByText("Voir le détail").click();
  await dream.getByRole("button", { name: "Premier client" }).click();
  await expect(dream.getByText("1/2 jalons")).toBeVisible();

  await page.getByText("Ajouter une idée").click();
  const form = page.locator("#projets > details").first();
  await form.getByLabel("Nom du projet").fill("Atelier, website builder");
  await form.getByLabel("Statut").selectOption("IN_PROGRESS");
  await form.getByLabel("Rêve relié").selectOption({ label: "Une agence produit à Dakar" });
  await form.getByRole("checkbox", { name: "Planifier" }).check();
  await form.getByLabel(/^Planifier\s:\scomment/).fill("Le MVP en six semaines");
  await form.getByLabel(/^Faisabilité technique/).selectOption("8");
  await form.getByLabel("Impact sociétal potentiel").selectOption("9");
  await form.getByLabel(/^Potentiel de revenu/).selectOption("8");
  await form.getByRole("button", { name: "Ajouter le projet" }).click();

  // Score 8,3 : il passe devant l'idée garée (5).
  await expect(projects).toHaveCount(2);
  const atelier = projects.first();
  await expect(atelier.getByRole("heading")).toHaveText("Atelier, website builder");
  await expect(atelier.getByText("8,3/10")).toBeVisible();
  await expect(atelier).toContainText("Rêve : Une agence produit à Dakar");
  await atelier.getByText("Voir le cadrage").click();
  await expect(atelier.getByText("1. Planifier")).toBeVisible();
  await expect(atelier.getByText("Le MVP en six semaines")).toBeVisible();

  await page.goto("/coulisses/boussole/reves?filtre=high");
  await expect(projects).toHaveCount(1);
  await page.goto("/coulisses/boussole/reves");

  await atelier.getByRole("button", { name: "En faire le projet actif" }).click();
  await expect(atelier.getByText("Projet actif", { exact: true })).toBeVisible();
  await projects.nth(1).getByRole("button", { name: "En faire le projet actif" }).click();
  await expect(page.locator("#projets").getByText("Projet actif", { exact: true })).toHaveCount(1);
  await expect(projects.nth(1).getByText("Projet actif", { exact: true })).toBeVisible();

  await page.goto("/coulisses");
  const main = page.getByRole("main");
  await expect(main.getByText("Saisie de la ponte", { exact: true })).toBeVisible();
  await expect(main.getByText("Idée · score 5/10", { exact: true })).toBeVisible();
  await expect(main.getByText("2 / 12 tâches", { exact: true }).first()).toBeVisible();
});

test("les tâches se cochent et les idées de post se notent", async ({ page }) => {
  await signIn(page);
  await page.goto("/coulisses/boussole/taches");
  await page.getByText("Nouvelle tâche").click();
  await page.getByLabel("Intitulé").fill("Appeler le designer");
  await page.getByLabel(/^Projet/).fill("SEETALMA");
  await page.getByRole("button", { name: "Ajouter la tâche" }).click();
  const done = page.getByRole("button", {
    name: /^Marquer\s«\sAppeler le designer\s»/,
  });
  await expect(done).toBeVisible();
  await done.click();
  await expect(page.getByText("Appeler le designer")).toHaveCount(0);
  await page.goto("/coulisses/boussole/taches?filtre=done");
  await expect(
    page.getByRole("button", { name: /^Rouvrir\s«\sAppeler le designer/ }),
  ).toBeVisible();

  await page.goto("/coulisses/boussole/publications?vue=idees");
  const quick = page
    .locator("form")
    .filter({ has: page.getByRole("button", { name: "Noter l'idée" }) });
  await quick.getByLabel("Une idée de post, en une phrase").fill("Pourquoi j'ai choisi Prisma");
  await quick.getByLabel("Thème").selectOption("LEARN");
  await quick.getByRole("button", { name: "Noter l'idée" }).click();
  await expect(page.getByRole("heading", { name: "Pourquoi j'ai choisi Prisma" })).toBeVisible();
  // La stratégie éditoriale est prête à la première visite.
  await expect(page.locator("#strategie li").first()).toBeVisible();
});

test("le plan à 30 jours se coche, et l'export de l'artefact s'importe", async ({ page }) => {
  await signIn(page);
  await page.goto("/coulisses/boussole/plans");
  const plan = page.locator("#plan-30");
  const first = plan.getByRole("button", { name: /^Cocher/ }).first();
  await first.click();
  await expect(plan.getByRole("button", { name: /^Décocher/ })).toHaveCount(1);

  await page.goto("/coulisses/boussole/reves");
  const exported = {
    projects: [{ id: "proj_e2e", name: "Projet importé", status: "En cours", feasibility: 7 }],
    tasks: [{ id: "task_e2e", title: "Tâche importée", status: "À faire", horizon: "Court terme" }],
    posts: [{ id: "post_e2e", title: "Post importé", pillar: "fintech", status: "Idée" }],
  };
  const upload = {
    name: "boussole.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify(exported)),
  };
  const importSection = page.locator("#import");
  await importSection.getByLabel("Fichier JSON").setInputFiles(upload);
  await importSection.getByRole("button", { name: "Importer" }).click();
  await expect(importSection.getByText(/^Importé\s: 1 projets, 1 tâches, 1 posts/)).toBeVisible();
  await expect(
    page.locator("#projets").getByRole("heading", { name: "Projet importé" }),
  ).toBeVisible();

  // Rejouer l'import met à jour, sans doublon.
  await importSection.getByLabel("Fichier JSON").setInputFiles(upload);
  await importSection.getByRole("button", { name: "Importer" }).click();
  await page.reload();
  await expect(
    page.locator("#projets").getByRole("heading", { name: "Projet importé" }),
  ).toHaveCount(1);
});

test("une demande avance dans son cycle", async ({ page }) => {
  await signIn(page);
  await page.goto("/coulisses/demandes");
  const request = page.getByRole("article").filter({ hasText: "Awa Ndiaye" });
  await request.getByLabel("Statut de la demande").selectOption("IN_DISCUSSION");
  await request.getByRole("button", { name: "Mettre à jour" }).click();
  await expect(request.getByText("Enregistré.")).toBeVisible();
  await expect(request.locator(".pill").first()).toHaveText("En discussion");

  await page.goto("/coulisses/demandes?statut=NEW");
  await expect(page.getByText("Aucune demande avec ce statut.")).toBeVisible();
});

test("les pages restent lisibles et accessibles à 360 et 1 440 px", async ({ page }) => {
  // Vingt-deux pages passées au crible : bien plus long qu'un test ordinaire.
  test.slow();
  await signIn(page);
  for (const width of [360, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    for (const path of [
      "/coulisses",
      "/coulisses/demandes",
      "/coulisses/cheikh-2-0",
      "/coulisses/boussole/reves",
      "/coulisses/boussole/taches",
      "/coulisses/boussole/publications",
      "/coulisses/boussole/publications?vue=idees",
      "/coulisses/boussole/agenda",
      "/coulisses/boussole/forces",
      "/coulisses/boussole/faiblesses",
      "/coulisses/boussole/plans",
    ]) {
      await page.goto(path);
      // Les formulaires repliés (modifier, supprimer, brief complet) comptent aussi.
      await page.evaluate(() =>
        document.querySelectorAll("details").forEach((d) => (d.open = true)),
      );
      const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
      expect(scrollWidth, `${path} à ${width} px`).toBeLessThanOrEqual(width);
      const results = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
        .analyze();
      const violations = results.violations.map(
        (violation) =>
          `${violation.id} : ${violation.nodes.map((node) => node.target.join(" ")).join(" | ")}`,
      );
      expect(violations, `${path} à ${width} px`).toEqual([]);
    }
  }
});

test("la déconnexion ferme la session en base", async ({ page }) => {
  await signIn(page);
  await page.goto("/coulisses");
  await page.getByRole("button", { name: "Se déconnecter" }).click();
  await expect(page).toHaveURL(/\/connexion$/);
  expect(await countSessions(OWNER_GITHUB_ID)).toBe(0);
  await page.goto("/coulisses");
  await expect(page).toHaveURL(/\/connexion$/);
});
