---
name: ceexfolio-design-jeu
description: "Le design de CEEXFolio : les deux artefacts (CEEXFolio pour le site public, La Boussole pour les Coulisses) font foi, à l'écran près, et passent avant tout autre skill de design. Utiliser avant de créer ou modifier un écran, un composant, une couleur, une classe CSS ou un visuel de ce dépôt, ou quand on dit « comme l'artefact », « dans le style du jeu », « comme la Boussole », « ajoute une page », « change la couleur ». Pour le téléphone et les gestes, ajouter ceexfolio-mobile-first ; pour les états et les erreurs, premium-app-design."
---

# Design de CEEXFolio : l'artefact fait foi

Décision de Cheikh du 2026-12-24 (ADR-006) : une **copie conforme**, pas une interprétation. Aucun
autre skill de design ne s'applique ici (`nextjs-app-design`, `frontend-design`, `antialgorithm`,
la partie visuelle de `premium-app-design`), même s'il se déclare obligatoire.

## 1. Quelle référence

| Où                                          | Référence                | Feuille de style                                                   |
| ------------------------------------------- | ------------------------ | ------------------------------------------------------------------ |
| `/`, `/metiers/*`, `/projets*`, `/contact*` | Artefact **CEEXFolio**   | `src/app/jeu.css`                                                  |
| `/coulisses/boussole`                       | Artefact **La Boussole** | `features/compass-game/compass-game.css` (la sienne, telle quelle) |
| Le reste des Coulisses, `/connexion`        | **La Boussole**          | la même, puis `components/coulisses/coulisses.css`                 |
| Services, blog, colophon, merci, 404, panne | Les pièces de CEEXFolio  | `src/app/jeu-pages.css`                                            |

Les artefacts sont dans l'espace Claude de Cheikh. Sans y avoir accès, le demander plutôt que de
deviner.

## 2. Changer quelque chose

1. **C'est dans l'artefact ?** Copier : mêmes tailles, mêmes textes, mêmes durées. Ne pas arrondir,
   ne pas « améliorer », ne pas ajouter de lien ni de bouton.
2. **Ça n'y est pas ?** Reprendre un élément qui y est déjà. Sur un écran de l'artefact, rien ne
   s'ajoute sans l'accord de Cheikh.
3. **Cheikh veut changer le design ?** L'artefact d'abord, le code ensuite.
4. **Mesurer** : `npm run fidelite -- <dossier de l'artefact>` ; 1 % d'écart au plus par écran.

Écarts admis, parce qu'ils ne se voient pas : zone à toucher agrandie, nom pour un lecteur d'écran,
vraie adresse de page, fichier servi par le site.

## 3. Le vocabulaire, pour ce que l'artefact n'a pas

- Deux coins coupés, en haut à gauche et en bas à droite (`cut`, `--ch`). Ni coin arrondi, ni ombre
  portée. Une découpe rogne le contour : le focus se dessine à l'intérieur.
- L'**or** veut dire « agis ici » ou « choisi » ; une seule action en or par zone.
- Titres en Anton, texte en Archivo, IBM Plex Mono pour les chiffres et les touches.
- Le fond reste discret, demande explicite de Cheikh. Une animation répond à un geste ; tout s'arrête
  avec « réduire les animations ».
- **Une page de plus est un écran du jeu**, jamais une page de lecture classique : elle garde la barre,
  les flèches et Échap, et reprend une pièce ci-dessous avant d'en inventer une. Son style va dans
  `jeu-pages.css` ; `jeu.css` reste la copie de l'artefact.
- Une couleur du site est un token de `globals.css`, avec son miroir dans `lib/design/tokens.ts`.
- Icônes : Tabler, comme les artefacts. Une icône nouvelle s'ajoute par
  `python3 scripts/subset-fonts.py`.

| Besoin                              | Pièce                                                     |
| ----------------------------------- | --------------------------------------------------------- |
| Choisir entre quelques offres       | `.combattants`, l'écran de sélection des services         |
| Présenter une offre, puis agir      | `CraftStage` et sa fiche ; l'action en or reste en vue    |
| Une pile à parcourir                | `Binder` et `OpenFolder` (`features/binder`)              |
| Dire une seule chose (merci, panne) | `Scene` (`components/game`) : un personnage, une réplique |
| Des chapitres à consulter           | `Dividers` (`features/colophon`) : un intercalaire ouvert |

## 4. Les pièces des Coulisses

| Besoin                               | Pièce (`src/components/coulisses`)                    |
| ------------------------------------ | ----------------------------------------------------- |
| Une page                             | Le dossier `(postes)` : barre, mer, clavier, messages |
| Une page en deux volets, à parcourir | `Journal`, avec sa fiche qui monte au téléphone       |
| Une fiche                            | `Parchment`, `Gain`, `Passage`, `Line`                |
| Un formulaire en fenêtre             | `Panel`, `AddPanel`, `EditPanel`                      |
| Envoyer sans perdre les champs       | `ActionForm`, `SubmitButton`                          |
| Champs                               | `Field`, `SelectField`, `ChoiceField`                 |
| Onglets, chapitres                   | `Chapters`, `Tabs`                                    |
| Suppression confirmée                | `DeletePanel`                                         |
| Message bref                         | `announce()`                                          |

`coulisses.css` ne touche jamais au jeu : chaque règle vit sous `#contenu`, `.co` ou
`.menu:has([data-post])`.

## 5. Textes et visuels

- Le site tutoie. Un bouton dit ce qui se passe. Textes publics en français **et** en anglais, avec
  les espaces insécables (un test les vérifie).
- Le personnage est toujours le même : barbe, lunettes rondes, bonnet. Au repos, son image seule
  (`still`) ; la planche des poses se charge après.
- Une illustration ne se fait jamais passer pour une capture de projet.

## Vérifier

- [ ] `npm run fidelite` sous 1 % ; les Coulisses regardées à côté de La Boussole
- [ ] Jour et nuit, français et anglais (site public) ; 360, 390 et 1 440 px
- [ ] `npm run verify -- --feature <la fonctionnalité>`
