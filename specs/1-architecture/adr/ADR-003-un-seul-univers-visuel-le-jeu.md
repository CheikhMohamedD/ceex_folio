---
id: ADR-003
title: Un seul univers visuel, le jeu, à la place du design system « Dossier »
status: superseded
date: 2026-12-24
superseded_by: ADR-006
---

# ADR-003 : Un seul univers visuel, le jeu, à la place du design system « Dossier »

> Remplacé le jour même par [ADR-006](ADR-006-les-deux-artefacts-font-foi.md) : l'artefact ne
> s'interprète plus, il se copie.

## Contexte

- Le site suivait le design system « Dossier » (papier, encre, tampons). L'artefact CEEXFolio en a
  proposé un autre : un jeu, de jour et de nuit, aux coins coupés, sur une mer de circuits.
- Demande du 2026-12-24 : « une refonte totale basée sur les 2 artefacts ».

## Décision

- Le jeu devient l'unique langage du site, Coulisses comprises. Les tokens gardent leur mécanique
  (`light-dark()` dans `globals.css`, miroir et contrastes testés dans `lib/design/tokens.ts`),
  avec de nouvelles valeurs.
- Deux registres : les **écrans du jeu** (roue, fiches, classeur, combat) occupent l'écran et
  prennent le clavier ; les **pages à lire** (services, blog, colophon, Coulisses) défilent, et la
  mer s'y retire.
- Les règles d'usage sont dans le skill `ceexfolio-design-jeu`.

## Alternatives écartées

- Garder « Dossier » pour les pages à lire : deux identités dans un même site.
- Un jeu partout, même pour lire : un long texte se lit mal sur un décor animé.

## Conséquences

- - Une seule identité, reconnaissable, du portfolio aux Coulisses.
- − Les sections « Prez » et « Hobbies » de l'ancien accueil ont disparu ; elles restent dans
  l'historique git.
- − Le travail de mouvement de la phase 4 (hero Three.js, View Transitions) est remplacé.

## Suivi

- Le skill personnel `nextjs-app-design` décrit un autre design system (canvas blanc) : ici, seule
  sa partie architecture s'applique.
