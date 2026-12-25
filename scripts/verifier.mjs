#!/usr/bin/env node
/**
 * Vérifie le projet, fonctionnalité par fonctionnalité (ADR-001).
 *
 *   npm run verify                         tout : types, lint, format, tests, build, budget, écrans, Coulisses
 *   npm run verify -- --feature FEAT-002   seulement les tests d'une fonctionnalité (option répétable)
 *   npm run verify -- --sans-build         sans reconstruire : les écrans tournent sur la dernière construction
 *   npm run verify -- --sans-ecran         sans navigateur
 *   npm run verify -- --sans-base          sans les tests des Coulisses qui demandent PostgreSQL
 *   npm run verify -- --base-seulement     la construction et ces tests-là seulement (job « coulisses » de la CI)
 *   npm run verify -- --liste              quelle fonctionnalité est prouvée par quels tests
 *
 * Chaque suite ne tourne qu'une fois ; ses résultats sont ensuite rangés par fonctionnalité.
 * Un fichier de test rattaché à aucune fonctionnalité est une erreur : rien ne se perd.
 * En CI, le tableau part dans le résumé du job ($GITHUB_STEP_SUMMARY).
 */
import { spawn } from "node:child_process";
import {
  appendFileSync,
  existsSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
} from "node:fs";
import net from "node:net";
import { tmpdir } from "node:os";
import path from "node:path";
import { stripVTControlCharacters } from "node:util";

/**
 * Une fonctionnalité et ses preuves. `unit` : débuts de chemin des tests Vitest ; `screens` :
 * fichiers Playwright du site public ; `owner` : fichiers Playwright qui demandent une base.
 * Une nouvelle fonctionnalité ajoute sa ligne ici, en même temps que ses tests.
 */
const FEATURES = [
  {
    id: "Socle",
    title: "Thème, textes, composants, SEO, sécurité, accessibilité",
    unit: ["src/components/", "src/i18n/", "src/lib/design/", "src/lib/security/"],
    screens: ["theme", "seo", "en-tetes", "accessibilite", "mise-en-page"],
    owner: [],
  },
  {
    id: "FEAT-001",
    title: "Le site public en jeu",
    unit: ["src/lib/game/"],
    screens: ["jeu", "pages"],
    owner: [],
  },
  {
    id: "FEAT-002",
    title: "Le combat contre le flou",
    unit: [
      "src/features/arena/",
      "src/features/contact/",
      "src/lib/contact/",
      "src/lib/pdf/brief",
      "src/lib/pdf/win-ansi",
    ],
    screens: ["contact"],
    owner: [],
  },
  {
    id: "FEAT-003",
    title: "La Boussole et les Coulisses à son image",
    unit: ["src/features/compass-game/", "src/lib/compass-game/"],
    screens: [],
    owner: ["coulisses-boussole"],
  },
  {
    // Traverse les autres : ses preuves sont dans leurs fichiers, et comptent aux deux endroits.
    id: "FEAT-004",
    title: "États d'interface et coupures du réseau",
    unit: [
      "src/app/errors",
      "src/components/coulisses/action-form",
      "src/features/compass-game/store",
    ],
    screens: ["contact", "seo"],
    owner: ["coulisses-boussole"],
  },
  {
    id: "Coulisses",
    title: "Accès réservé, demandes, Cheikh 2.0, carnets",
    unit: [
      "src/features/cheikh-2-0/",
      "src/features/compass/",
      "src/features/inbox/",
      "src/lib/auth/",
      "src/lib/cheikh/",
      "src/lib/compass/",
      "src/lib/pdf/framing",
    ],
    screens: ["coulisses"],
    owner: ["coulisses-proprietaire"],
  },
];

const ROOT = process.cwd();
const args = process.argv.slice(2);
const has = (flag) => args.includes(flag);
const wanted = args.flatMap((arg, index) =>
  arg === "--feature" && args[index + 1] ? [args[index + 1].toLowerCase()] : [],
);
const chosen = FEATURES.filter(
  ({ id }) => wanted.length === 0 || wanted.includes(id.toLowerCase()),
);
const ownerOnly = has("--base-seulement");
const everything = wanted.length === 0;

const specPath = (name) => `tests/e2e/${name}.spec.ts`;
const seconds = (ms) => (ms < 1000 ? `${ms} ms` : `${(ms / 1000).toFixed(1).replace(".", ",")} s`);

// ── Résultats ───────────────────────────────────────────────────────────────

const results = [];
/** ok : true, false, ou null quand la vérification n'a pas eu lieu (et `detail` dit pourquoi). */
function note(group, name, ok, detail = "", ms = 0) {
  results.push({ group, name, ok, detail, ms });
  const mark = ok === null ? "–" : ok ? "✔" : "✗";
  console.log(
    `${mark} [${group}] ${name}${detail ? ` : ${detail}` : ""}${ms ? ` (${seconds(ms)})` : ""}`,
  );
}

function run(command, commandArgs, env = {}) {
  return new Promise((resolve) => {
    const started = Date.now();
    const child = spawn(command, commandArgs, {
      cwd: ROOT,
      env: { ...process.env, ...env },
      shell: process.platform === "win32",
    });
    let output = "";
    child.stdout.on("data", (chunk) => (output += chunk));
    child.stderr.on("data", (chunk) => (output += chunk));
    child.on("close", (code) => resolve({ code: code ?? 1, output, ms: Date.now() - started }));
  });
}

/** Une commande du projet : réussie ou non, avec la fin de sa sortie en cas d'échec. */
async function command(name, script, success = "") {
  const { code, output, ms } = await run("npm", ["run", "--silent", script]);
  const tail = output.trim().split("\n").slice(-12).join("\n");
  note("Global", name, code === 0, code === 0 ? success : "voir ci-dessous", ms);
  if (code !== 0) console.log(`${tail}\n`);
  return code === 0;
}

// ── Correspondance entre tests et fonctionnalités ───────────────────────────

function files(folder, pattern) {
  return readdirSync(path.join(ROOT, folder), { recursive: true })
    .map((file) => path.posix.join(folder, String(file).split(path.sep).join("/")))
    .filter((file) => pattern.test(file) && !file.startsWith("src/generated/"));
}

function checkMapping() {
  const unit = files("src", /\.test\.tsx?$/).filter(
    (file) => !FEATURES.some((feature) => feature.unit.some((prefix) => file.startsWith(prefix))),
  );
  const specs = files("tests/e2e", /\.spec\.ts$/).filter(
    (file) =>
      !FEATURES.some(({ screens, owner }) => [...screens, ...owner].map(specPath).includes(file)),
  );
  const orphans = [...unit, ...specs];
  note(
    "Global",
    "Chaque test est rattaché à une fonctionnalité",
    orphans.length === 0,
    orphans.length ? `à ajouter dans scripts/verifier.mjs : ${orphans.join(", ")}` : "",
  );
}

// ── Suites de tests ─────────────────────────────────────────────────────────

const reports = mkdtempSync(path.join(tmpdir(), "verifier-"));
const readReport = (file) => (existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : null);

/** Compte réussis, échoués et sautés, avec le nom des premiers échecs. */
function tally(tests) {
  const failed = tests.filter((test) => test.state === "failed");
  return {
    ok: tests.length > 0 && failed.length === 0,
    detail:
      `${tests.filter((test) => test.state === "passed").length} réussis` +
      (failed.length
        ? `, ${failed.length} en échec : ${failed
            .slice(0, 3)
            .map((test) => test.name)
            .join(" ; ")}`
        : "") +
      (tests.length === 0 ? ", aucun test trouvé" : ""),
  };
}

async function unitTests() {
  const features = chosen.filter((feature) => feature.unit.length > 0);
  if (features.length === 0) return;
  const report = path.join(reports, "vitest.json");
  const filters = everything ? [] : [...new Set(features.flatMap((feature) => feature.unit))];
  const { output, ms } = await run("npx", [
    "--no",
    "vitest",
    "run",
    "--reporter=json",
    `--outputFile=${report}`,
    ...filters,
  ]);
  const json = readReport(report);
  if (!json) {
    note("Global", "Tests unitaires", false, "Vitest n'a pas démarré", ms);
    console.log(output.trim().split("\n").slice(-12).join("\n"));
    return;
  }
  const tests = json.testResults.flatMap((file) =>
    // Un fichier qui ne se charge pas n'a aucun test : il compte pour un échec.
    (file.assertionResults.length
      ? file.assertionResults
      : [{ status: file.status, fullName: file.name }]
    ).map((test) => ({
      file: path.relative(ROOT, file.name).split(path.sep).join("/"),
      name: test.fullName,
      state: test.status === "passed" ? "passed" : test.status === "failed" ? "failed" : "skipped",
    })),
  );
  note(
    "Global",
    "Tests unitaires",
    tests.every((test) => test.state !== "failed"),
    tally(tests).detail,
    ms,
  );
  for (const feature of features) {
    const own = tests.filter((test) => feature.unit.some((prefix) => test.file.startsWith(prefix)));
    const { ok, detail } = tally(own);
    note(feature.id, "unitaires", ok, detail);
  }
}

/** Un message d'erreur sans les couleurs du terminal. */
const plain = (text) => stripVTControlCharacters(text).trim();

/** La cause de chaque échec, dans le journal : sur GitHub, c'est la première chose qu'on lit. */
function explain(tests) {
  for (const test of tests.filter(({ state }) => state === "failed").slice(0, 5)) {
    console.log(`\n  ${test.name}`);
    for (const cause of test.causes.slice(0, 5)) {
      console.log(cause.split("\n").slice(0, 14).join("\n").replace(/^/gm, "    "));
    }
  }
}

/** Les tests d'un rapport Playwright, à plat : fichier, nom, configuration, état. */
function flatten(suite, found = []) {
  for (const spec of suite.specs ?? []) {
    for (const test of spec.tests) {
      found.push({
        file: `tests/e2e/${path.basename(spec.file)}`,
        name: `${spec.title} (${test.projectName})`,
        state: { expected: "passed", flaky: "passed", skipped: "skipped" }[test.status] ?? "failed",
        causes: test.results.at(-1)?.errors.map((error) => plain(error.message ?? "")) ?? [],
      });
    }
  }
  for (const child of suite.suites ?? []) flatten(child, found);
  return found;
}

async function screenTests(kind, label, start) {
  const features = chosen.filter((feature) => feature[kind].length > 0);
  if (features.length === 0) return;
  const report = path.join(reports, `${kind}.json`);
  const specs = [...new Set(features.flatMap((feature) => feature[kind].map(specPath)))];
  const [bin, ...prefix] = start;
  // En CI, le rapport HTML part aussi avec le job : c'est lui qu'on ouvre après un échec.
  const reporter = process.env.CI ? "json,html" : "json";
  const { output, ms } = await run(bin, [...prefix, ...specs, `--reporter=${reporter}`], {
    PLAYWRIGHT_JSON_OUTPUT_NAME: report,
    PLAYWRIGHT_HTML_OPEN: "never",
  });
  const json = readReport(report);
  if (!json) {
    note("Global", label, false, "Playwright n'a pas démarré", ms);
    console.log(output.trim().split("\n").slice(-12).join("\n"));
    return;
  }
  const tests = json.suites.flatMap((suite) => flatten(suite));
  // Une panne hors des tests (serveur qui ne démarre pas) ne laisse aucun résultat.
  const broken = json.errors?.[0]?.message;
  note("Global", label, !broken && tally(tests).ok, broken ?? tally(tests).detail, ms);
  explain(tests);
  for (const feature of features) {
    const own = tests.filter((test) => feature[kind].map(specPath).includes(test.file));
    const { ok, detail } = tally(own);
    note(feature.id, kind === "owner" ? "écrans, sur une vraie base" : "écrans", ok, detail);
  }
}

function databaseAnswers() {
  const url = new URL(
    process.env.E2E_DATABASE_URL ?? "postgresql://ceex:ceex@localhost:5433/ceexfolio_test",
  );
  return new Promise((resolve) => {
    const socket = net.connect({ host: url.hostname, port: Number(url.port || 5432) });
    const done = (answer) => {
      socket.destroy();
      resolve(answer);
    };
    socket.setTimeout(2000, () => done(false));
    socket.once("connect", () => done(true));
    socket.once("error", () => done(false));
  });
}

async function ownerTests() {
  if (chosen.every((feature) => feature.owner.length === 0)) return;
  if (!(await databaseAnswers())) {
    // Sur un poste, l'absence de base se voit sans bloquer ; en CI, c'est un échec.
    note(
      "Global",
      "Coulisses sur PostgreSQL",
      process.env.CI || ownerOnly ? false : null,
      "base injoignable, lance npm run db:up",
    );
    return;
  }
  await screenTests("owner", "Coulisses sur PostgreSQL", ["node", "scripts/e2e-coulisses.mjs"]);
}

// ── Déroulé ─────────────────────────────────────────────────────────────────

async function main() {
  if (has("--liste")) {
    for (const { id, title, unit, screens, owner } of FEATURES) {
      console.log(`${id} : ${title}`);
      for (const proof of [...unit, ...screens.map(specPath), ...owner.map(specPath)]) {
        console.log(`  ${proof}`);
      }
    }
    return;
  }
  if (chosen.length === 0) {
    console.error(`Fonctionnalité inconnue : ${wanted.join(", ")}. Voir --liste.`);
    process.exitCode = 2;
    return;
  }

  if (everything && !ownerOnly) {
    checkMapping();
    await command("Types", "typecheck", "0 erreur");
    await command("Lint et accessibilité du code", "lint", "0 avertissement");
    await command("Format", "format:check");
  }
  if (!ownerOnly) await unitTests();

  let built = existsSync(path.join(ROOT, ".next/BUILD_ID"));
  if (everything && !has("--sans-build"))
    built = await command("Construction de production", "build");
  if (!built) {
    note("Global", "Écrans", false, "aucune construction, lance npm run build");
  } else {
    if (everything && !ownerOnly) await command("Budget JavaScript de l'accueil", "budget");
    if (!has("--sans-ecran")) {
      if (!ownerOnly) {
        await screenTests("screens", "Écrans, 360 et 1 440 px, clair et sombre", [
          "npx",
          "--no",
          "playwright",
          "test",
        ]);
      }
      if (!has("--sans-base")) await ownerTests();
    }
  }

  const failures = results.filter((result) => result.ok === false);
  const headline = failures.length
    ? `${failures.length} vérification(s) en échec`
    : "Toutes les vérifications passent";
  console.log(`\n${headline}`);
  if (process.env.GITHUB_STEP_SUMMARY) {
    const rows = results.map(
      ({ group, name, ok, detail, ms }) =>
        `| ${group} | ${name} | ${ok === null ? "–" : ok ? "✅" : "❌"} | ${detail.replaceAll("|", "/").replaceAll("\n", " ")} | ${ms ? seconds(ms) : ""} |`,
    );
    appendFileSync(
      process.env.GITHUB_STEP_SUMMARY,
      [
        `## ${headline}`,
        "",
        "| Groupe | Vérification | Résultat | Détail | Durée |",
        "|---|---|---|---|---|",
        ...rows,
        "",
      ].join("\n"),
    );
  }
  process.exitCode = failures.length ? 1 : 0;
}

try {
  await main();
} finally {
  rmSync(reports, { recursive: true, force: true });
}
