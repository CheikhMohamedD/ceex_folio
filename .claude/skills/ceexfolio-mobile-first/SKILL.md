---
name: ceexfolio-mobile-first
description: "Règles téléphone de CEEXFolio et de La Boussole : 360 px d'abord, zones du pouce, gestes de glissement, clavier virtuel, réseau instable, et la façon de le prouver. Utiliser pour toute page, tout composant, formulaire, geste ou mise en page de ce dépôt, et dès qu'on parle de mobile, téléphone, swipe, responsive, cible tactile, 360 px, encoche ou lenteur. En complément de ceexfolio-design-jeu."
---

# Téléphone d'abord

Beaucoup de visiteurs ont un Android d'entrée de gamme, une main occupée et une 3G ou 4G variable. Un
écran n'est pas fini tant qu'il n'est pas vérifié à **360 px**. L'apparence, elle, vient de
l'artefact (skill `ceexfolio-design-jeu`) : ces règles la servent sans la changer.

## 1. Mise en page

- Écrire d'abord pour 360 px, puis élargir. Le point de bascule du jeu est **900 px** (barre du bas en
  onglets, un seul panneau à la fois) ; les pages à lire utilisent `sm`, `md`, `lg`.
- Hauteurs en `dvh`, jamais en `vh`. Un écran du jeu retire `--haut` et `--cmd`.
- `env(safe-area-inset-bottom)` sous tout ce qui touche le bas de l'écran.
- Un tableau devient des cartes sous 768 px (`DataTable` le fait). Rien ne défile de côté, sauf une
  rangée d'onglets, qui montre qu'elle continue.
- Quand la place manque, on fait comme l'artefact. Sur le site public, aucun texte sous **12 px** ;
  dans les Coulisses, les tailles de La Boussole.

## 2. Le pouce

- La zone qui répond fait **44 × 44 px** au moins. Le dessin garde la taille de l'artefact ; c'est un
  `::before` transparent qui l'agrandit.
- L'action principale est en bas, à portée du pouce ; fermer et revenir aussi, ou d'un glissement.
- L'appui se voit tout de suite (`:active`), avant la réponse du serveur.

## 3. Glisser

Un seul moteur par monde : `src/lib/game/gesture.ts` pour le site,
`src/features/compass-game/engine/gestures.js` pour la Boussole. Ne pas en écrire un troisième.

- Un geste, un rôle : de côté, le voisin (métier, dossier, page, boss) ; vers le bas, fermer.
- Le contenu suit le doigt, et l'on voit où l'on va avant de lâcher.
- Les 16 px de chaque bord sont laissés au geste « retour » du téléphone.
- Ce qui se glisse se fait aussi d'un bouton visible et au clavier.
- La zone la plus profonde gagne : une carte glisse avant sa page.

## 4. Saisie

- Champs à 16 px au moins (sinon iOS zoome), `inputMode` et `autoComplete` justes.
- Le champ actif reste visible quand le clavier monte ; un formulaire défile plutôt que de se tasser.
- Ce qui est écrit survit à une erreur, à un rechargement et à une coupure.

## 5. Réseau

- L'image principale d'un écran est préchargée et pèse moins de 90 Ko (`still`, `public/jeu/poses`).
  Ensuite viennent GSAP, les planches de poses, puis les sons.
- On peut toucher une réponse avant que le jeu soit prêt : `lib/game/early-tap.ts` la rejoue.
- Three.js et GSAP ne se chargent jamais avant que la page serve ; aucun des deux dans le JavaScript
  initial (`npm run budget`).
- Pas de préchargement des sons si l'économiseur de données est actif.
- Un envoi qui échoue le dit sous le bouton, et garde tout.

## Prouver

Automatique, à 360 px, de jour et de nuit : débordement, cibles, tailles de texte et axe-core
(`tests/e2e/mise-en-page.spec.ts`, `accessibilite.spec.ts`, `coulisses-boussole.spec.ts`). Une page
nouvelle s'ajoute à leurs listes.

À la main, ce que les tests ne voient pas :

- [ ] 360 × 640 et 390 × 844 : rien d'important sous la barre du bas
- [ ] Clavier ouvert : le champ actif et le bouton restent visibles
- [ ] D'une main : chaque glissement part, et « retour » du téléphone marche encore
