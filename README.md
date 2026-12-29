# CEEXFolio

Le portfolio de Cheikh Diack, ingénieur full-stack et designer à Dakar, en forme de jeu.

- **Le site public**, en français et en anglais : une roue de sept métiers, un classeur de projets,
  et un combat contre « le flou » qui transforme une envie en demande claire, avec son brief en PDF.
  Les services, le blog et `/colophon` se jouent dans le même décor.
- **Les Coulisses**, privées : les demandes reçues, Cheikh 2.0, et **La Boussole**, un jeu de quêtes
  et de boss enregistré en base. Toutes leurs pages ont son interface.

Le design est la copie conforme de deux artefacts, CEEXFolio et La Boussole
([ADR-006](specs/1-architecture/adr/ADR-006-les-deux-artefacts-font-foi.md)).

Tout se joue à la souris, au clavier et au doigt, de jour comme de nuit, à partir de 360 px.

## Où lire quoi

| Question                                 | Fichier                                           |
| ---------------------------------------- | ------------------------------------------------- |
| À quoi sert le site, pour qui            | [`specs/0-charter.md`](specs/0-charter.md)        |
| Comment il est construit, et pourquoi    | [`specs/1-architecture/`](specs/1-architecture)   |
| Ce que fait chaque fonctionnalité        | [`specs/2-features/`](specs/2-features/README.md) |
| Les mots du projet                       | [`specs/3-glossary.md`](specs/3-glossary.md)      |
| Comment y travailler, règles à respecter | [`CLAUDE.md`](CLAUDE.md)                          |

## Démarrer

Prérequis : Node.js 24 LTS, version 24.15 ou plus récente (voir `.nvmrc`), et npm.

```bash
nvm install    # dernière version de Node 24
npm ci         # versions exactes du package-lock.json
npm run dev    # http://localhost:3000
```

Installe toujours les dépendances avec `npm ci` sur la machine qui lance le site :
Next.js, Tailwind CSS et Lightning CSS embarquent des binaires propres à chaque
système, donc un dossier `node_modules` copié depuis Linux ne marche pas sur macOS.

## Scripts

| Commande                    | Rôle                                                                   |
| --------------------------- | ---------------------------------------------------------------------- |
| `npm run dev`               | Serveur de développement (Turbopack)                                   |
| `npm run build`             | Construction de production : pages générées à l'avance                 |
| `npm start`                 | Sert la construction                                                   |
| `npm run verify`            | Tout vérifier, fonctionnalité par fonctionnalité (voir « Vérifier »)   |
| `npm run lint`              | ESLint avec jsx-a11y, aucun avertissement toléré                       |
| `npm run typecheck`         | Types des routes et des messages, puis TypeScript strict               |
| `npm test`                  | Vitest : contrastes, miroir des tokens, en-têtes, messages, composants |
| `npm run e2e`               | Playwright et axe-core sur la construction                             |
| `npm run format`            | Prettier, classes Tailwind triées                                      |
| `npm run budget`            | Compare le JavaScript de l'accueil à la mesure de référence            |
| `npm run budget:record`     | Enregistre une nouvelle mesure de référence                            |
| `npm run lighthouse`        | Lighthouse CI sur cinq pages, trois passages chacune                   |
| `npm run fidelite`          | Compare le site construit à l'artefact CEEXFolio, pixel par pixel      |
| `npm run lighthouse:record` | Enregistre les scores de la dernière exécution                         |
| `npm run check`             | Lint, types et tests unitaires d'un coup                               |
| `npm run db:migrate`        | Applique les migrations Prisma à la base de `DATABASE_URL`             |
| `npm run db:up`             | Démarre PostgreSQL 16 dans Docker (`compose.yaml`, port 5433)          |
| `npm run db:down`           | Arrête le conteneur ; les données restent dans son volume              |
| `npm run e2e:coulisses`     | Parcours du propriétaire des Coulisses sur la base de test Docker      |

## Vérifier

```bash
npx playwright install chromium             # la première fois
npm run verify                              # types, lint, format, tests, build, budget, écrans, Coulisses
npm run verify -- --feature FEAT-002        # une seule fonctionnalité
npm run verify -- --sans-build --sans-base  # sur la dernière construction, sans PostgreSQL
npm run verify -- --liste                   # quelle fonctionnalité est prouvée par quels tests
```

Chaque fichier de test est rattaché à une fonctionnalité dans `scripts/verifier.mjs` ; un test oublié
fait échouer la commande. La CI lance la même chose à chaque pull request et met le tableau dans le
résumé du job. Si un Chromium est déjà installé ailleurs,
`PLAYWRIGHT_CHROMIUM_EXECUTABLE=/chemin/vers/chrome` évite le téléchargement.

Ce qui est vérifié à chaque fois :

- **Contrastes AA** : `src/lib/design/tokens.ts` décrit chaque paire de couleurs. Les tests vérifient
  chacune de jour et de nuit, et contrôlent que ce miroir dit la même chose que `globals.css`.
- **Lisible à 360 px** : Playwright ouvre chaque page à 360 et 1 440 px, de jour et de nuit. Il
  refuse tout défilement horizontal, tout texte sous 12 px, toute zone à toucher sous 44 px au
  téléphone et toute violation WCAG 2.2 AA relevée par axe-core.
- **Budget JavaScript** : `quality/js-budget.json` garde la mesure de référence du JavaScript initial
  de l'accueil. Une pull request peut l'augmenter de 10 % au plus. GSAP, Three.js et jsPDF se
  chargent à la demande et restent hors de cette mesure.
- **Lighthouse** : performance à 90 au moins, accessibilité à 100, LCP sous 2,5 s, sur un réseau 4G
  lent réellement ralenti (`throttlingMethod: devtools`), pas estimé après coup.

La fidélité au design se mesure à part, car l'artefact n'est pas dans le dépôt :

```bash
npm run build && npm run start -- --port 3200   # dans un terminal
npm run fidelite -- <dossier de l'artefact>     # dans un autre ; planches dans test-results/fidelite
```

`/colophon` affiche ces mesures, lues à la construction : après `npm run budget:record` ou
`npm run lighthouse:record`, reconstruis le site.

## Structure

```
src/
  app/(site)/           le site public (FR et EN)
  app/(jeu)/            la connexion, les Coulisses et La Boussole, dans l'interface de La Boussole
  app/jeu.css           le style de l'artefact CEEXFolio, copié tel quel
  app/jeu-pages.css     les écrans qu'il n'a pas, faits de ses pièces ; globals.css porte les tokens
  components/game/      la coque du jeu : barres, fenêtres, mer, gestes, sons
  components/coulisses/ barre, journal, parchemins, panneaux et clavier des Coulisses
  content/              métiers, services, projets et articles (MDX)
  features/crafts/      la roue des métiers et leurs fiches
  features/binder/      le classeur des projets
  features/intro/       le chargement et la rencontre avec Cheikh
  features/arena/       le combat contre le flou
  features/colophon/    les intercalaires du colophon : palette, pièces, moteur, scores
  features/contact/     l'envoi des demandes
  features/compass-game/  La Boussole : moteur du jeu, enregistrement, sauvegarde
  features/compass/     ses carnets : rêves, tâches, publications, agenda…
  features/inbox/       la boîte des demandes
  features/cheikh-2-0/  générateur, sas, historique, feuille de route
  server/               le seul accès à la base, à Better Auth, Resend, Turnstile et aux fichiers
  i18n/                 next-intl : français et anglais, messages typés
  lib/                  fonctions pures et testées
specs/                  charte, architecture, décisions, fonctionnalités et leurs preuves
tests/e2e/              Playwright et axe-core
scripts/                vérification, budget JavaScript, scores Lighthouse, polices
quality/                mesures de référence affichées par /colophon
.claude/                skills du projet et plugins de la méthode
motion/                 le motion Fekk, projet voisin hors du site
```

Chaque feature des Coulisses suit le même découpage : `queries.ts` pour lire (après
`requireOwner()`), `schema.ts` pour les schémas Zod, `actions.ts` pour les Server Actions.
Les imports vont vers l'intérieur, et ESLint (`no-restricted-imports`) refuse les autres :

- `app/` n'importe pas `server/` : une page passe par `features/*/queries.ts` et `actions.ts` ;
- `components/` n'importe ni `server/` ni `features/` : il reçoit données et actions en props ;
- `server/` n'importe ni `features/`, ni `components/`, ni `app/` ;
- `lib/` n'importe rien de l'application.

Les maquettes (`Portfolio wireframe directions/`, exports HTML à la racine) et `motion/`
restent dans le dépôt, mais hors du lint, de TypeScript, de Prettier et de Tailwind.

## Design

**Les deux artefacts font foi**, à l'écran près : CEEXFolio pour le site public, La Boussole pour les
Coulisses. Les règles sont dans deux skills du projet : `.claude/skills/ceexfolio-design-jeu` et
`.claude/skills/ceexfolio-mobile-first`. L'essentiel :

- Une couleur est un token de `src/app/globals.css`, écrit `light-dark(jour, nuit)`. Pour en changer
  une, modifie aussi `src/lib/design/tokens.ts` : les tests refusent un miroir faux.
- Le thème suit l'appareil ; le choix du visiteur est gardé dans le navigateur (`ceex-theme`) et
  appliqué avant le premier affichage, sans flash.
- Polices, icônes, images et sons sont servis par le site. Après une mise à jour d'un paquet
  `@fontsource` ou un changement d'icône, relance `python3 scripts/subset-fonts.py` (il demande
  `fonttools` et `brotli`).
- Le logo est tracé dans `src/lib/design/logo.ts`. Après un changement, `node scripts/icones.mjs`
  redessine le favicon, l'icône Apple et celles du manifeste.
- Tous les textes sont dans `src/i18n/messages/`. Les composants client n'en reçoivent que ce dont ils
  ont besoin.

## Contact

`/contact` a deux portes :

- **Les liens directs** : WhatsApp, email, GitHub, LinkedIn.
- **Le combat**, `/contact/parcours` : neuf questions contre le flou, un récapitulatif à
  corriger, puis le brief, à envoyer par WhatsApp ou par email, ou à garder en PDF (jsPDF, généré
  dans le navigateur). L'envoi ouvre la messagerie du visiteur, et une copie rejoint les Coulisses
  par une Server Action, avec un score de qualification de 0 à 4
  (`src/lib/contact/qualification.ts`).

Le code suit l'architecture habituelle : schémas Zod partagés par le navigateur et la
Server Action (`src/features/contact/schema.ts`), service testé avec des dépendances
injectées (`service.ts`), et seul `src/server/` touche la base, Resend et Turnstile.

Protection : champ piège, Cloudflare Turnstile (si ses clés sont définies), et
5 envois par adresse IP et par heure (`CONTACT_RATE_LIMIT`), l'adresse n'étant gardée que
sous forme d'empreinte HMAC. Avant l'envoi, le visiteur lit qu'une copie est gardée 12 mois (loi
sénégalaise n° 2008-12). L'effacement au bout de 12 mois n'est pas encore automatique.

Aucune variable n'est nécessaire pour construire le site. Pour recevoir de vraies
demandes, copie `.env.example` et renseigne :

| Variable                                                 | Rôle                                                                 |
| -------------------------------------------------------- | -------------------------------------------------------------------- |
| `DATABASE_URL`                                           | PostgreSQL (Neon, Supabase…), puis `npm run db:migrate`              |
| `RESEND_API_KEY`, `RESEND_FROM`                          | Notification à chaque demande, accusé de réception au client         |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY` | Turnstile ; la CSP n'ouvre `challenges.cloudflare.com` qu'avec elles |
| `IP_HASH_SECRET`                                         | Clé de l'empreinte des adresses IP                                   |

Sans base, les demandes restent en mémoire en développement (et en test, avec
`CONTACT_STORE=memory`) ; en production, la copie est refusée sans bruit : le brief arrive quand
même, par WhatsApp ou par email.

## Mouvement et réseau

- Le site public bouge en CSS et avec GSAP, qui ne se charge qu'une fois la page affichée. Three.js ne sert que dans La Boussole.
- Avec « réduire les animations », rien ne bouge et tout reste utilisable.
- Une coupure du réseau ne fait rien perdre : les réponses du combat restent sur l'appareil, et une
  quête de La Boussole repart d'elle-même au retour de la connexion.

## Coulisses

L'espace privé, en français seulement, jamais indexé (noindex, `robots.txt`, absent du
plan du site) et sans aucun lien public : `/connexion`, puis quatre postes, dans l'interface de
La Boussole (touches 1 à 5, flèches, `?` pour l'aide).

- **`/coulisses`** : le rituel du vendredi sur un écran (feuille de route, demandes
  nouvelles, projet actif).
- **`/coulisses/demandes`** : les briefs reçus, filtrés par statut ; le
  statut suit le cycle Nouvelle, Qualifiée, En discussion, Gagnée, Perdue.
- **`/coulisses/cheikh-2-0`** : l'outil d'origine, passé du navigateur à la base. Bugs,
  boucle du bâtisseur, générateur de prompt (six champs, score de clarté), sas des projets
  (quatre questions, verdict), dossier PDF de sept pages (`src/lib/pdf/framing.ts`, même
  moteur que le brief client), historique des fiches et feuille de route sur 30 jours.
  Une idée au parking part dans la Boussole en un clic.
- **`/coulisses/boussole`** : La Boussole, en jeu. Une carte de quêtes par domaine, des boss, un
  journal et une fiche de personnage ; un gardien pose une question avant chaque quête acquise. Ses
  carnets (bouton « Carnets » ou touche 5) ouvrent les projets, rêves, tâches, publications, agenda, forces,
  faiblesses et plans.

La partie vit en base, jamais dans le code. Le menu du jeu télécharge une sauvegarde, et la restaure
sur une base vide ; ce fichier est personnel et ne va pas dans le dépôt
([ADR-004](specs/1-architecture/adr/ADR-004-donnees-personnelles-hors-du-code.md)).

Seul ton identifiant GitHub **numérique** entre, vérifié à trois niveaux :

1. **Proxy** (`src/proxy.ts`) : sans cookie, redirection vers `/connexion` sans requête en
   base ; avec un cookie, la session est relue et l'identifiant comparé.
2. **Better Auth** (`src/server/auth.ts`) : `validateUserInfo` refuse tout profil GitHub
   dont l'identifiant n'est pas `ALLOWED_GITHUB_ID`, avant toute création de compte ; un
   crochet refuse toute session qui ne serait pas reliée à ce compte ; aucune liaison de
   compte par email.
3. **`requireOwner()`** (`src/server/owner.ts`) au début de chaque page et de chaque
   Server Action.

Tout refus, et toute erreur de connexion, mène à `/connexion/refus`, une page neutre.
Seule `/connexion` laisse un formulaire partir vers `github.com` (`form-action` de la
CSP).

| Variable                                   | Rôle                                                                   |
| ------------------------------------------ | ---------------------------------------------------------------------- |
| `BETTER_AUTH_SECRET`                       | Signature des cookies de session (`openssl rand -base64 32`)           |
| `BETTER_AUTH_URL`                          | Adresse publique ; par défaut `NEXT_PUBLIC_SITE_URL`                   |
| `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET` | Application OAuth GitHub, retour sur `<site>/api/auth/callback/github` |
| `ALLOWED_GITHUB_ID`                        | Ton identifiant numérique : `https://api.github.com/users/<pseudo>`    |

Sans l'une d'elles (ou sans `DATABASE_URL`), personne n'entre et `/api/auth` répond 404.

### Base de données locale (Docker)

`compose.yaml` décrit un PostgreSQL 16, la version de la production. Sa base `ceexfolio`
sert au développement ; `npm run e2e:coulisses` crée à côté `ceexfolio_test`, vidée à
chaque passage. Il faut Docker Desktop, OrbStack ou Colima.

```bash
npm run db:up    # démarre PostgreSQL sur le port 5433
# dans .env.local : DATABASE_URL=postgresql://ceex:ceex@localhost:5433/ceexfolio
DATABASE_URL=postgresql://ceex:ceex@localhost:5433/ceexfolio npm run db:migrate
npm run dev
```

Prisma ne lit pas `.env.local`, d'où l'adresse répétée pour les migrations.

### Tests des Coulisses

`tests/e2e/coulisses.spec.ts` vérifie, sans base, que personne n'entre : redirections,
adresses encodées, page de refus neutre, noindex, CSP. `tests/e2e/coulisses-proprietaire.spec.ts`
joue le parcours du propriétaire sur la base de test, à 360 px : tableau de bord, feuille
de route, fiche de cadrage et son PDF, parking vers la Boussole, rêves et projet actif,
statut d'une demande, accessibilité à 360 et 1 440 px, déconnexion ; et un autre compte
GitHub refusé malgré une vraie session. `tests/e2e/coulisses-boussole.spec.ts` joue une partie
entière, au doigt à 360 px et au clavier à 1 440 px.

```bash
npm run db:up
npm run build
npm run e2e:coulisses
```

La connexion GitHub elle-même passe par github.com : le test crée donc en base ce
qu'elle aurait créé (utilisateur, compte GitHub, session) et signe le cookie comme Better
Auth, avec des secrets de test (`tests/e2e/support/coulisses-env.ts`). Le script refuse
toute base dont le nom ne finit pas par `_test`. La CI rejoue ce parcours à chaque pull
request, avec le même `compose.yaml`.

## Sécurité

- Les en-têtes HTTP sont définis dans `src/lib/security/headers.ts` et appliqués par
  `next.config.ts`. Les pages sont générées à la construction, donc sans nonce par
  requête : la CSP garde `'unsafe-inline'` pour les scripts que Next.js insère, et ferme
  tout le reste (aucune origine externe, pas d'`eval` en production, pas d'iframe). Seule
  exception : Turnstile, quand ses clés sont configurées.
- La CI lance CodeQL, Trivy (dépendances et secrets), `npm audit` sur les dépendances de
  production, et produit une SBOM CycloneDX à chaque tag `v*`. Dependabot propose les
  mises à jour chaque lundi.
- Les actions GitHub sont épinglées par SHA de commit. trivy-action l'est sur la v0.36.0,
  publiée après le détournement de ses tags en mars 2026
  ([GHSA-69fq-xp46-6x23](https://github.com/aquasecurity/trivy/security/advisories/GHSA-69fq-xp46-6x23)).

### Exceptions connues

- `npm audit` signale cinq alertes élevées dans l'outillage de lint : `braces`
  ([GHSA-vfj7-8cjw-p6xm](https://github.com/advisories/GHSA-vfj7-8cjw-p6xm)), via
  `eslint-config-next`. Aucune version corrigée n'existe, et rien n'en part en production.
  La CI audite donc les dépendances du site avec `--omit=dev`.
- `overrides`, dans `package.json`, impose les versions corrigées de `effect` et de `mysql2`, que
  Prisma 7 embarque en version vulnérable. À retirer quand Prisma les met à jour.
- ESLint 10 : `eslint-plugin-react`, `eslint-plugin-import` et `eslint-plugin-jsx-a11y`
  déclarent encore ESLint 9 comme pair, mais fonctionnent. Les règles jsx-a11y sont
  relevées en erreur dans `eslint.config.mjs`, à partir du plugin déjà chargé par
  `eslint-config-next`.

## Mise en ligne

Une étiquette `vX.Y.Z` sur `main` construit les images sur GitHub, puis le serveur les récupère :
préparation du serveur, réglages et retour en arrière dans [`deploy/README.md`](deploy/README.md),
raisons du choix dans l'[ADR-007](specs/1-architecture/adr/ADR-007-production-en-conteneurs-sur-un-vps.md).

## Licence

MIT, voir [LICENSE](LICENSE).
