---
id: ADR-002
title: La Boussole tourne hors de React, dans sa propre page
status: proposed
date: 2026-12-24
---

# ADR-002 : La Boussole tourne hors de React, dans sa propre page

## Contexte

- La Boussole existait en artefact : environ 6 000 lignes de JavaScript et une feuille de style de
  140 Ko, mises au point écran par écran avec Cheikh (carte 3D, arbres, combats, gestes, clavier).
- Demande du 2026-12-24 : « qu'on puisse faire tout ce qui est sur les artefacts au niveau du
  site ». La réécrire en composants aurait pris des semaines, avec le risque de perdre des détails
  déjà validés.
- Son style définit des classes courtes (`.btn`, `.pan`, `.titre`) qui entreraient en conflit avec
  celles du site.

## Décision

- Le moteur reste en JavaScript, en modules (`src/features/compass-game/engine/`), chargé seulement
  dans le navigateur. React pose son balisage une fois, puis n'y touche plus.
- La Boussole a sa **propre mise en page racine** (`src/app/(jeu)`) : ses styles et son moteur ne
  croisent jamais ceux du site. Passer de l'un à l'autre recharge la page.
- Le moteur ne connaît ni la base ni Next.js : il lit et écrit par une mémoire typée (`store.ts`),
  qui appelle les Server Actions, annule une écriture refusée et prévient ceux qui écoutent.
- Tout ce qui entre en base passe par les schémas de `src/lib/compass-game/state.ts`.

## Alternatives écartées

- Réécrire en React : trop long pour le même résultat à l'écran.
- Une iframe : deux documents, deux historiques, et un clavier qui se perd entre les deux.
- Un seul document avec des styles préfixés : 9 000 lignes de style à préfixer, sans gain visible.

## Conséquences

- - Le jeu est celui de l'artefact, écran pour écran, avec une vraie base.
- - Le JavaScript du site public n'en contient pas une ligne.
- − Le moteur n'est pas typé de l'intérieur : ses frontières le sont (`game.d.ts`, `store.ts`,
  `state.ts`), et ses parcours sont couverts dans un vrai navigateur.
- − Ses textes sont dans le moteur, en français seulement, hors des messages traduits.
- − La feuille de style empile des retouches successives : dette assumée.

## Suivi

- Réduire `compass-game.css` : retirer les règles écrasées, écran par écran.
- Pour toute nouvelle page de la Boussole, préférer un composant React branché sur `store.ts`.
