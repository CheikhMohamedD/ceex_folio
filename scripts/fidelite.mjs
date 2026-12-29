#!/usr/bin/env node
/**
 * Mesure l'écart entre le site construit et l'artefact CEEXFolio, sa seule référence (ADR-006).
 *
 *   npm run build && npm run start -- --port 3200
 *   npm run fidelite -- ../artefact-ceexfolio [filtre]
 *
 * Le premier argument est le dossier de l'artefact, téléchargé depuis Claude (index.html et ses
 * fichiers). Chaque écran est photographié des deux côtés, à 1 440 et 390 px, de jour et de nuit,
 * sans animation ni appel extérieur. Une planche « artefact | site » par écran va dans
 * test-results/fidelite/, et la commande échoue si un écran dépasse SEUIL % de pixels différents.
 * Le logo de l'en-tête, seul écart demandé par Cheikh (ADR-006), est caché des deux côtés.
 */
import { createReadStream, existsSync, mkdirSync, statSync, writeFileSync } from "node:fs";
import http from "node:http";
import path from "node:path";
import { chromium } from "@playwright/test";

const SEUIL = 1;
const SITE = process.env.SITE ?? "http://localhost:3200";
const SORTIE = "test-results/fidelite";
const [dossier, filtre = ""] = process.argv.slice(2);
if (!dossier || !existsSync(path.join(dossier, "index.html"))) {
  console.error("Usage : npm run fidelite -- <dossier de l'artefact> [filtre]");
  process.exit(2);
}

/** [écran, ancre de l'artefact, adresse du site] */
const ECRANS = [
  ["accueil", "#metiers", "/"],
  ["fiche-full-stack", "#metier-full", "/metiers/full-stack"],
  ["fiche-creative-coding", "#metier-code", "/metiers/creative-coding"],
  ["projets", "#projets", "/projets"],
  ["dossier-seetkofii", "#projet-seetkofii", "/projets/seetkofii"],
  ["contact", "#contact", "/contact"],
];
const TAILLES = [
  [1440, 900],
  [390, 844],
];
const TYPES = {
  ".html": "text/html",
  ".js": "text/javascript",
  ".css": "text/css",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
  ".png": "image/png",
};

/** Sert l'artefact sur un port libre, sans rien exposer hors de son dossier. */
function servir(racine) {
  const base = path.resolve(racine);
  const serveur = http.createServer((requete, reponse) => {
    const demande = decodeURIComponent(new URL(requete.url, "http://x").pathname);
    const fichier = path.join(base, demande);
    if (!fichier.startsWith(base) || !existsSync(fichier) || !statSync(fichier).isFile()) {
      reponse.writeHead(404).end();
      return;
    }
    const type = TYPES[path.extname(fichier)] ?? "application/octet-stream";
    reponse.writeHead(200, { "content-type": type });
    createReadStream(fichier).pipe(reponse);
  });
  return new Promise((resolve) => serveur.listen(0, "127.0.0.1", () => resolve(serveur)));
}

/** Les adresses d'un hôte précis, et de lui seul. */
const vers =
  (hote, morceau = "") =>
  (url) =>
    url.hostname === hote && url.pathname.includes(morceau);

/** Les polices et les bibliothèques que l'artefact prend sur des CDN, servies par node_modules. */
async function horsLigne(contexte) {
  const police = (famille, fichier, graisse) =>
    `@font-face{font-family:'${famille}';font-weight:${graisse};font-display:block;src:url(http://polices.local/${fichier}) format('woff2')}`;
  const feuille = [
    police("Anton", "@fontsource/anton/files/anton-latin-400-normal.woff2", 400),
    police(
      "Archivo",
      "@fontsource-variable/archivo/files/archivo-latin-wght-normal.woff2",
      "100 900",
    ),
    ...[400, 500, 600].map((graisse) =>
      police(
        "IBM Plex Mono",
        `@fontsource/ibm-plex-mono/files/ibm-plex-mono-latin-${graisse}-normal.woff2`,
        graisse,
      ),
    ),
  ].join("");
  const entetes = { "access-control-allow-origin": "*" };
  await contexte.route(vers("fonts.googleapis.com"), (route) =>
    route.fulfill({ contentType: "text/css", body: feuille }),
  );
  await contexte.route(vers("polices.local"), (route) =>
    route.fulfill({
      headers: entetes,
      path: `node_modules${new URL(route.request().url()).pathname}`,
    }),
  );
  await contexte.route(vers("cdn.jsdelivr.net", "/npm/@tabler"), (route) =>
    route.fulfill({
      headers: entetes,
      path: `node_modules/@tabler/icons-webfont/dist/${new URL(route.request().url()).pathname.split("/dist/")[1]}`,
    }),
  );
  await contexte.route(vers("cdnjs.cloudflare.com", "gsap"), (route) =>
    route.fulfill({ path: "node_modules/gsap/dist/gsap.min.js" }),
  );
}

async function photographier(contexte, adresse, ancre) {
  const page = await contexte.newPage();
  await page.addInitScript(() => {
    sessionStorage.setItem("ceex-charge", "1");
    localStorage.setItem("ceex-connu", "true");
    localStorage.setItem("ceex-vu", "true");
  });
  await page.goto(adresse, { waitUntil: "load" });
  await page.addStyleTag({ content: ".marque{visibility:hidden}" });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(1200);
  if (ancre && ancre !== "#metiers") {
    // Les dossiers se mesurent une fois les polices là : on navigue ensuite, pas avant.
    await page.evaluate((hash) => (location.hash = hash), ancre);
    await page.waitForTimeout(700);
  }
  const image = await page.screenshot();
  await page.close();
  return image.toString("base64");
}

/** Part de pixels nettement différents, et planche des deux images. */
function comparer(page, artefact, site) {
  return page.evaluate(
    async ([a, b]) => {
      const lire = async (donnees) => {
        const image = new Image();
        image.src = `data:image/png;base64,${donnees}`;
        await image.decode();
        return image;
      };
      const [gauche, droite] = [await lire(a), await lire(b)];
      const { width, height } = gauche;
      const toile = document.createElement("canvas");
      toile.width = width * 2 + 8;
      toile.height = height;
      const dessin = toile.getContext("2d", { willReadFrequently: true });
      dessin.fillStyle = "#f0f";
      dessin.fillRect(0, 0, toile.width, height);
      dessin.drawImage(gauche, 0, 0);
      dessin.drawImage(droite, width + 8, 0);
      const x = dessin.getImageData(0, 0, width, height).data;
      const y = dessin.getImageData(width + 8, 0, width, height).data;
      let differents = 0;
      for (let i = 0; i < x.length; i += 4) {
        const ecart =
          0.299 * Math.abs(x[i] - y[i]) +
          0.587 * Math.abs(x[i + 1] - y[i + 1]) +
          0.114 * Math.abs(x[i + 2] - y[i + 2]);
        if (ecart > 24) differents++;
      }
      const planche = toile.toDataURL("image/png").split(",")[1];
      return { part: (100 * differents) / (width * height), planche };
    },
    [artefact, site],
  );
}

const serveur = await servir(dossier);
const artefact = `http://127.0.0.1:${serveur.address().port}/index.html`;
const navigateur = await chromium.launch({
  executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE || undefined,
});
mkdirSync(SORTIE, { recursive: true });
const calcul = await navigateur.newPage();
let trop = 0;
for (const [nom, ancre, chemin] of ECRANS) {
  for (const [largeur, hauteur] of TAILLES) {
    for (const ciel of ["light", "dark"]) {
      const cle = `${nom}-${largeur}-${ciel === "light" ? "jour" : "nuit"}`;
      if (!cle.includes(filtre)) continue;
      const telephone = largeur < 700;
      const contexte = await navigateur.newContext({
        viewport: { width: largeur, height: hauteur },
        isMobile: telephone,
        hasTouch: telephone,
        colorScheme: ciel,
        reducedMotion: "reduce",
        locale: "fr-FR",
      });
      await horsLigne(contexte);
      const { part, planche } = await comparer(
        calcul,
        await photographier(contexte, artefact, ancre),
        await photographier(contexte, SITE + chemin),
      );
      await contexte.close();
      writeFileSync(path.join(SORTIE, `${cle}.png`), Buffer.from(planche, "base64"));
      if (part > SEUIL) trop++;
      console.log(`${part > SEUIL ? "✗" : "✓"} ${cle.padEnd(34)} ${part.toFixed(2)} %`);
    }
  }
}
await navigateur.close();
serveur.close();
console.log(trop ? `${trop} écran(s) au-dessus de ${SEUIL} %.` : `Tout est sous ${SEUIL} %.`);
process.exit(trop ? 1 : 0);
