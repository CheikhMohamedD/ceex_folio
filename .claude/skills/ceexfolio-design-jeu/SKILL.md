---
name: ceexfolio-design-jeu
description: "Le design system du jeu CEEXFolio : tokens de jour et de nuit, coins coupés, écrans du jeu ou pages à lire, composants existants, règles de décor et de texte. Utiliser avant de créer ou modifier un écran, un composant, une couleur, une classe CSS ou un visuel de ce dépôt, ou quand on dit « dans le style du jeu », « comme la Boussole », « ajoute une page », « change la couleur ». Pas pour le téléphone et les gestes (ceexfolio-mobile-first), ni pour les états et les erreurs (premium-app-design)."
---

# Design du jeu CEEXFolio

Tout doit se sentir comme un jeu, sans que le décor passe devant le contenu.

## 1. Choisir le registre

| Registre     | Pages                                       | Règles                                                                                    |
| ------------ | ------------------------------------------- | ----------------------------------------------------------------------------------------- |
| Écran du jeu | `/`, `/metiers/*`, `/projets*`, `/contact*` | Remplit l'écran (`GameView`), prend les flèches du clavier, la mer est visible            |
| Page à lire  | services, blog, colophon, Coulisses         | Commence par `<Masthead>` : il retire la mer et rend les flèches au défilement            |
| La Boussole  | `/coulisses/boussole`                       | Sa propre feuille de style et son moteur (ADR-002) ; rien du site n'y entre, ni l'inverse |

Une page nouvelle qui a plus d'un écran de texte est une page à lire.

## 2. Couleurs

- Une couleur est un token, jamais une valeur en dur. Les noms : `paper`, `sheet`, `kraft`, `ink`,
  `ink-soft`, `rule`, `stamp`, `stamp-strong`, `success`, `error`, et `--or` pour l'action.
- Changer ou ajouter une couleur = `src/app/globals.css` **et** `src/lib/design/tokens.ts`. Le test
  refuse un miroir faux ou un contraste sous le seuil.
- L'**or** veut dire « agis ici » ou « choisi ». Une seule action en or par zone.
- `stamp-strong` pour un texte coloré ; `stamp` seulement pour un grand titre.
- Exceptions admises aux valeurs en dur : les dessins (`src/lib/game/*`, SVG), le PDF, les images de
  partage, le moteur de la Boussole.

## 3. Formes

- La signature : **deux coins coupés**, en haut à gauche et en bas à droite. Utilitaire `cut`, taille
  par `--ch` (22 px pour un grand panneau, 14 par défaut, 9 pour un choix, 6 pour une étiquette).
- Pas de coin arrondi, pas d'ombre portée, pas de dégradé décoratif. Le relief vient des aplats
  `paper` → `sheet` → `kraft`.
- Une découpe rogne le contour : le focus se dessine **à l'intérieur** (`box-shadow: inset`).

## 4. Texte

- Titres en Anton (`font-display`), tout le reste en Archivo. IBM Plex Mono : touches du clavier et
  chiffres techniques seulement.
- Le site tutoie. Une phrase dit une chose. Un bouton dit ce qui se passe : « Envoyer à Cheikh ».
- Pas de petites capitales espacées au-dessus d'un titre, pas de flèche ajoutée au bout d'un lien.
- Tout texte public est dans `src/i18n/messages/fr.json` **et** `en.json`, avec les espaces insécables
  (un test les vérifie).

## 5. Réutiliser avant de créer

| Besoin                            | Composant ou classe                                     |
| --------------------------------- | ------------------------------------------------------- |
| Action                            | `buttonClasses()`, `ButtonLink` ; dans le jeu `.btn.or` |
| Onglet, filtre, sommaire          | `.chip` avec `aria-current` ou `aria-pressed`           |
| État (« Nouvelle », « critique ») | `.pill`                                                 |
| Panneau                           | `<Sheet>` ou `bg-sheet cut`                             |
| Champ                             | `<Field>`, `SelectField`                                |
| Page de panne                     | `<Breakdown>`                                           |
| Statut fort, un par page          | `<Stamp>`                                               |
| Page des Coulisses                | `CoulissesShell`, `CoulissesSection`, `StatTiles`       |

Un nouveau composant public rejoint la section « Composants » de `/colophon`.

## 6. Décor et mouvement

- Le fond reste discret : c'est une demande explicite de Cheikh. Si un trait passe derrière un
  texte, le décor recule, pas le texte.
- Une animation répond à un geste ou montre ce qui a changé ; 0,2 s pour un panneau, 0,15 s pour le
  refermer. Tout s'arrête avec « réduire les animations ».
- Un son accompagne un geste, jamais l'inverse ; il se coupe d'un bouton.

## 7. Visuels

- Le personnage est toujours le même : barbe, lunettes rondes, bonnet ou capuche. Une tenue par
  métier (`public/jeu/tenues`), douze poses par planche.
- Images en WebP. Aucune image d'une marque ou d'un personnage existant.
- Une illustration ne se fait jamais passer pour une capture de projet.

## Vérifier

- [ ] De jour, de nuit, en français, en anglais (site public)
- [ ] 360 px et 1 440 px (skill `ceexfolio-mobile-first`)
- [ ] `npm run verify -- --feature <la fonctionnalité>`
