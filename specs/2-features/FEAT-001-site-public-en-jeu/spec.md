---
id: FEAT-001
title: Le site public en jeu
status: draft
owner: "@CheikhMohamedD"
updated: 2026-12-28
related_adrs: [ADR-006]
---

# FEAT-001 : Le site public en jeu

> TL;DR : l'accueil, les projets et le contact sont la copie conforme de l'artefact CEEXFolio, de
> jour comme de nuit, à la souris, au clavier et au doigt ; les autres pages se jouent avec les mêmes
> pièces.

## Why

Montrer sept métiers dans une seule personne, et le faire vivre plutôt que l'écrire (charte,
« Problème »). Demandes du 2026-12-24 : une refonte
totale basée sur l'artefact CEEXFolio, puis « une copie conforme de l'artefact dans le projet », puis
garder les pages que l'artefact n'a pas, en les alignant sur le jeu.

## What

### Scope

- **Accueil** (`/`) : la roue des sept métiers. Au téléphone, elle tourne au doigt et le métier du
  bas est choisi.
- **Fiche d'un métier** (`/metiers/<slug>`) : la tenue, les outils, les projets liés, et le métier
  voisin d'un glissement, d'une flèche ou d'un bouton.
- **Classeur** (`/projets`) : les sept dossiers ; chacun s'ouvre à son adresse
  (`/projets/<slug>`) et couvre tout l'écran, comme dans l'artefact.
- **Logo** : en haut à gauche de chaque page, il ramène à l'accueil. Il sert aussi d'icône
  quand le site est posé sur l'écran d'accueil d'un téléphone. Le favicon n'en garde que les initiales,
  « CF », car le nom entier ne se lit pas à 16 px. L'écran de chargement, le brief en PDF et les images
  de partage gardent le nom en toutes lettres.
- **Chargement** à la première visite, puis **rencontre** avec Cheikh, qu'on peut passer.
- **Jour et nuit** : le réglage de l'appareil, puis le choix du visiteur (touche J).
- **Sons** : muets tant que rien n'est touché ; coupés d'un bouton (touche S), choix retenu.
- **Clavier** : flèches, 1 à 3, Échap ; la barre du bas ne montre que les touches utiles ici.
- **Services** (`/services`) : un écran de sélection, un combattant par offre ; chaque fiche dit pour
  qui, ce que le client reçoit et les étapes, et mène au combat avec le type de projet déjà choisi.
- **Blog** (`/blog`) : le classeur, un dossier par article, et une jauge de lecture. Sans article,
  Cheikh annonce les premiers.
- **Colophon** (`/colophon`) : six intercalaires, un seul ouvert à la fois, chacun à son adresse
  (`#palette`, `#mesures`…).
- **Une réplique par écran** pour dire une seule chose : demande reçue, adresse inconnue, panne.
- Ces pages n'ont pas de lien depuis les écrans de l'artefact, qui restent sa copie.

### Hors périmètre

- De vraies captures de projet (FEAT-005).
- Une version anglaise du colophon.

### Interface contracts

- Pages `/`, `/metiers/<slug>`, `/projets`, `/projets/<slug>`, `/services`, `/services/<slug>`, `/blog`,
  `/blog/<slug>`, en français et sous `/en` ; `/colophon`, en français.
- `/favicon.ico`, `/icon.svg`, `/apple-icon.png` et `/manifest.webmanifest`, avec ses icônes de 192 et
  512 px et une version « maskable ».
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
   390 px, de jour et de nuit, **then** aucun écran ne dépasse 1 % de pixels différents, logo mis à
   part (ADR-006).
9. **Given** un visiteur sans JavaScript, **when** il ouvre une page, **then** le contenu et les
   liens sont là.
10. **Given** les services, **when** le visiteur choisit une offre puis « Démarrer un projet »,
    **then** le combat s'ouvre après la première question, avec ce type de projet.
11. **Given** une fiche de service au clavier, **when** il appuie sur ← ou →, puis Échap, **then** la
    fiche voisine s'affiche, puis la liste des services.
12. **Given** l'adresse d'un intercalaire du colophon, **when** elle s'ouvre, au téléphone aussi,
    **then** sa fiche seule est affichée, son titre à l'écran.
13. **Given** un blog sans article, **when** il s'ouvre, **then** l'écran le dit et propose les projets
    et le flux RSS.
14. **Given** n'importe quelle page publique, en français ou en anglais, **when** elle s'affiche,
    **then** le logo est en haut à gauche, répond sur 44 px, se nomme « CEEXFolio, accueil » ou
    « CEEXFolio, home » pour un lecteur d'écran, et ramène à l'accueil de cette langue.
15. **Given** un téléphone, **when** le visiteur ajoute le site à son écran d'accueil, **then** l'icône
    est le logo, et aucune découpe du système ne touche ses lettres.

### États de l'écran

| État                 | Ce que voit l'utilisateur                                              |
| -------------------- | ---------------------------------------------------------------------- |
| Chargement           | Une course de Cheikh vers le jeu, seulement si la page n'est pas prête |
| Première utilisation | La rencontre, trois questions, un bouton « Passer »                    |
| Erreur               | FEAT-004                                                               |
| Adresse inconnue     | « Ici, il n'y a que du brouillard », et le chemin du retour            |
| Blog sans article    | « Les premiers articles arrivent bientôt », les projets et le flux RSS |

### Sur téléphone (360 px)

Trois onglets en bas (Métiers, Projets, Contact) ; la roue tourne au pouce ; les dossiers du
classeur défilent ; rencontre, ciel et son restent en haut.

## How

- `src/features/crafts`, `src/features/binder`, `src/features/intro`, `src/features/colophon`,
  `src/components/game`, `src/lib/game` ; `src/app/jeu.css` (l'artefact) et `src/app/jeu-pages.css` (le
  reste).

## Open questions

- Où placer l'entrée des services et du blog, puisque l'artefact n'en a pas ? — Cheikh
- Les sons ont été composés sans être écoutés en conditions réelles : à valider à l'oreille. — Cheikh

## Changelog

- 2026-12-24 : spec rédigée à partir de l'artefact CEEXFolio et des demandes du jour.
- 2026-12-24 : copie conforme (ADR-006) ; plus de bouton EN ni de liens de bas de page ; critère 8.
- 2026-12-24 : services, blog, colophon, merci, 404 et panne deviennent des écrans du jeu ; critères 10
  à 13.
- 2026-12-28 : le centre du code QR de Cheikh devient le logo et l'icône du site, et ses initiales le
  favicon ; critères 14 et 15.
