# CEEXFolio

Le portfolio de Cheikh Diack, en jeu (site public, français et anglais), et ses Coulisses privées,
dont La Boussole. Le `README.md` décrit le projet et ses commandes ; `specs/` dit ce qu'il doit
faire ; ce fichier dit comment y travailler.

@AGENTS.md

## Où trouver quelle règle

Une règle est écrite à un seul endroit. Avant de toucher à…

| Sujet                                     | Source                                                                            |
| ----------------------------------------- | --------------------------------------------------------------------------------- |
| Ce que doit faire une fonctionnalité      | `specs/2-features/FEAT-XXX-<slug>/spec.md`                                        |
| Une décision d'architecture               | `specs/1-architecture/adr/`                                                       |
| Le sens d'un mot                          | `specs/3-glossary.md`                                                             |
| L'apparence : les deux artefacts font foi | ADR-006, puis skill `ceexfolio-design-jeu`                                        |
| Le téléphone, les gestes, 360 px          | skill `ceexfolio-mobile-first`                                                    |
| Les états, les erreurs (Glide Studio)     | skill `premium-app-design` (plugin `ceex-shared`), `references/interaction.md`    |
| L'architecture Next.js                    | skill `nextjs-app-design`, partie architecture ; son design ne s'applique pas ici |
| Next.js 16 lui-même                       | `node_modules/next/dist/docs/`                                                    |
| La Boussole, son moteur et sa mémoire     | ADR-002, puis `src/features/compass-game/store.ts`                                |

## Non négociable

1. **Aucune donnée personnelle dans le dépôt**, qui est public : ni quête, ni boss, ni fiche du
   joueur, ni sauvegarde, même dans un test ou une spec (ADR-004). Les exemples sont inventés.
2. **Rien de la Boussole ni des Coulisses côté public** : ni lien, ni donnée, ni image. Seul
   `/colophon` peut dire que cet espace existe.
3. **Chaque page privée et chaque Server Action privée commence par `requireOwner()`** (ADR-005).
4. **L'artefact fait foi** (ADR-006) : le site public est la copie de l'artefact CEEXFolio, les
   Coulisses ont l'interface de La Boussole. Aucun autre skill de design ne s'applique, et rien ne
   s'ajoute à un écran de l'artefact sans l'accord de Cheikh.
5. **360 px d'abord** : aucun défilement horizontal, 44 px de zone à toucher, textes de 12 px au moins
   sur le site public ; le clavier et le doigt font tout ce que fait la souris.
6. **Jour et nuit, français et anglais** : un écran public n'est fini que dans les quatre cas.
7. **Une coupure du réseau ne fait rien perdre** : une réponse ou une quête reste, et l'écran le dit.
8. **Aucune origine externe** : polices, icônes, images, scripts et sons sont servis par le site.
9. **Les imports vont vers l'intérieur** : `app` → `features` → `server` → `lib` (ESLint le vérifie).
10. **Ne rien inventer** : ni chiffre, ni client, ni résultat dans une étude de cas. Un inconnu
    devient une question ouverte.

## Code system

Méthode specs → code → preuve (plugin `ceex-code-system`). Point d'entrée : skill `code-workflow`.
Specs dans `specs/` ; ce tableau est le profil lu par chaque skill `code-*`.

| Clé                                | Valeur                                                                                                          |
| ---------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| Langue des specs et de l'interface | français (site public aussi en anglais) ; code, commits et PR en anglais                                        |
| Skills de connaissance             | Architecture : `nextjs-app-design` · Design system : `ceexfolio-design-jeu` · Mobile : `ceexfolio-mobile-first` |
| Démarrer la base                   | `npm run db:up` (PostgreSQL 16 dans Docker, port 5433)                                                          |
| Lancer l'app                       | `npm run dev`, puis http://localhost:3000                                                                       |
| Vérifier                           | `npm run verify` ; une seule fonctionnalité : `npm run verify -- --feature FEAT-XXX`                            |
| Vérifier vite                      | `npm run check` (lint, types, tests unitaires)                                                                  |
| Tests                              | `npm test` ; écrans : `npm run e2e` ; Coulisses : `npm run e2e:coulisses`                                       |
| Build                              | `npm run build`                                                                                                 |
| Audit des écrans                   | `npm run e2e` : axe-core, débordement, cibles et tailles de texte ; fidélité : `npm run fidelite -- <artefact>` |
| Largeurs à vérifier                | 360 px et 1 440 px, de jour et de nuit                                                                          |
| Migrations                         | Prisma : `npx prisma migrate dev --name <nom>`, puis `npm run db:migrate`                                       |
| Données de démo                    | aucune ; les tests créent les leurs dans une base `_test`                                                       |
| Branches                           | `feat/FEAT-XXX-<slug>`, `fix/<slug>`, `docs/<slug>`, `adr/ADR-XXX-<slug>`                                       |
| Commits et PR                      | Conventional Commits en anglais ; PR avec `pr-description` ; aucune signature d'IA                              |
| Dossier projet                     | aucun                                                                                                           |
| Règles non négociables             | section « Non négociable » de ce fichier                                                                        |

Une fonctionnalité nouvelle ajoute, dans la même PR : sa spec, ses tests, et sa ligne dans
`scripts/verifier.mjs`. Une spec reste `draft` tant que Cheikh ne l'a pas acceptée.

## Journal des skills (Watashi no hakken)

Quand un skill ou une collection présenté dans le classeur Hakken a **réellement servi** ici, l'usage
se journalise dans le classeur : accord permanent de Cheikh du 2026-12-24, sans redemander.

- Où : `~/Documents/Hakken/videos/<fiche>.assets/journal.json`, sur sa machine.
- Quoi : `date`, `title`, `project` (« CEEXFolio » ou « La Boussole »), `did`, `result` (`teste`,
  `adopte` ou `abandonne`), `why`, et si possible une capture.
- Comment : ajouter à la fin, ne jamais réordonner ni réécrire une entrée. Un usage par entrée ;
  un skill chargé mais pas appliqué ne compte pas.
- Le reste (reconstruire le classeur, le mettre à jour) suit le skill `hakken-video`.
- Sans accès à ce dossier, le dire et donner l'entrée prête à coller.
