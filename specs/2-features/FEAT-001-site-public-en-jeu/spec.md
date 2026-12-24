---
id: FEAT-001
title: Le site public en jeu
status: draft
owner: "@CheikhMohamedD"
updated: 2026-12-24
related_adrs: [ADR-006]
---

# FEAT-001 : Le site public en jeu

> TL;DR : l'accueil, les projets et le contact sont la copie conforme de l'artefact CEEXFolio, de
> jour comme de nuit, à la souris, au clavier et au doigt.

## Why

Montrer sept métiers dans une seule personne, et le faire vivre plutôt que l'écrire (charte,
« Problème »). Demandes du 2026-12-24 : une refonte
totale basée sur l'artefact CEEXFolio, puis « une copie conforme de l'artefact dans le projet ».

## What

### Scope

- **Accueil** (`/`) : la roue des sept métiers. Au téléphone, elle tourne au doigt et le métier du
  bas est choisi.
- **Fiche d'un métier** (`/metiers/<slug>`) : la tenue, les outils, les projets liés, et le métier
  voisin d'un glissement, d'une flèche ou d'un bouton.
- **Classeur** (`/projets`) : les sept dossiers ; chacun s'ouvre à son adresse
  (`/projets/<slug>`) et couvre tout l'écran, comme dans l'artefact.
- **Chargement** à la première visite, puis **rencontre** avec Cheikh, qu'on peut passer.
- **Jour et nuit** : le réglage de l'appareil, puis le choix du visiteur (touche J).
- **Sons** : muets tant que rien n'est touché ; coupés d'un bouton (touche S), choix retenu.
- **Clavier** : flèches, 1 à 3, Échap ; la barre du bas ne montre que les touches utiles ici.
- Pages que l'artefact n'a pas (services, blog, colophon) : même vocabulaire, à leur adresse, sans lien
  depuis les écrans du jeu.

### Hors périmètre

- De vraies captures de projet (FEAT-005).
- Une version anglaise du colophon.

### Interface contracts

- Pages `/`, `/metiers/<slug>`, `/projets`, `/projets/<slug>`, en français et sous `/en`.
- Redirection permanente de `/projets/seetalma` vers `/projets/seetkofii`.
- Rangés dans le navigateur : thème, son, prénom donné à la rencontre, chargement déjà vu.
- Base : aucun changement. Service externe : aucun.

### Acceptance criteria

1. **Given** un visiteur sur l'accueil, **when** il choisit un métier, **then** sa fiche s'ouvre à
   sa propre adresse, et le retour du navigateur ramène à la roue.
2. **Given** une fiche de métier, **when** il appuie sur ← ou →, ou glisse, **then** le métier
   voisin s'affiche.
3. **Given** le classeur, **when** il ouvre un dossier, **then** l'étude de cas s'affiche et son
   adresse se partage, avec sa propre image.
4. **Given** un écran de 360 px, **when** n'importe quelle page s'affiche, **then** rien ne déborde,
   chaque cible répond sur 44 px au moins et aucun texte n'est sous 12 px.
5. **Given** le jour ou la nuit, **when** axe-core analyse chaque page, **then** il ne relève aucune
   violation WCAG 2.2 AA.
6. **Given** « réduire les animations », **when** le site s'affiche, **then** rien ne bouge et tout
   reste utilisable.
7. **Given** une première visite, **when** le visiteur passe le chargement ou la rencontre, **then**
   ils ne reviennent pas.
8. **Given** l'artefact et le site côte à côte, **when** `npm run fidelite` les compare à 1 440 et
   390 px, de jour et de nuit, **then** aucun écran ne dépasse 1 % de pixels différents.
9. **Given** un visiteur sans JavaScript, **when** il ouvre une page, **then** le contenu et les
   liens sont là.

### États de l'écran

| État                 | Ce que voit l'utilisateur                                              |
| -------------------- | ---------------------------------------------------------------------- |
| Chargement           | Une course de Cheikh vers le jeu, seulement si la page n'est pas prête |
| Première utilisation | La rencontre, trois questions, un bouton « Passer »                    |
| Erreur               | FEAT-004                                                               |
| Adresse inconnue     | « Ici, il n'y a que du brouillard », et le chemin du retour            |

### Sur téléphone (360 px)

Trois onglets en bas (Métiers, Projets, Contact) ; la roue tourne au pouce ; les dossiers du
classeur défilent ; rencontre, ciel et son restent en haut.

## How

- `src/features/crafts`, `src/features/binder`, `src/features/intro`, `src/components/game`,
  `src/lib/game`, `src/app/jeu.css`.

## Open questions

- Les sons ont été composés sans être écoutés en conditions réelles : à valider à l'oreille. — Cheikh

## Changelog

- 2026-12-24 : spec rédigée à partir de l'artefact CEEXFolio et des demandes du jour.
- 2026-12-24 : copie conforme (ADR-006) ; plus de bouton EN ni de liens de bas de page ; critère 8.
