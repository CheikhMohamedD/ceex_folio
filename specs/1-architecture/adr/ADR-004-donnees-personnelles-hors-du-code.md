---
id: ADR-004
title: Les données personnelles vivent en base, jamais dans le code
status: proposed
date: 2026-12-24
---

# ADR-004 : Les données personnelles vivent en base, jamais dans le code

## Contexte

- Le dépôt est public. La Boussole contient des quêtes, des boss et une fiche du joueur : des
  projets, des proches, une date de naissance.
- `src/lib/compass/entries.ts` contient déjà, en clair, des forces, des faiblesses et des plans : ils
  servent de contenu de départ à la base.

## Décision

- Aucune quête, aucun boss, aucun gardien, aucune fiche dans le code, les tests ou les specs. La
  partie entre par un **fichier de sauvegarde** que le propriétaire importe
  (`/coulisses/boussole`, « Carnets »).
- Les libellés du code sont neutres (« Couple », « Entrepreneuriat ») ; les mots du joueur viennent
  de sa fiche (`profil/domaines`).
- Les images de la Boussole et la sauvegarde sont servies par des routes qui vérifient la session et
  répondent 404 à tout autre visiteur.

## Alternatives écartées

- Un fichier chiffré dans le dépôt : un secret de plus à garder, et un historique qui n'oublie rien.
- Un script d'insertion lancé à la main : il finirait par être enregistré avec le reste.

## Conséquences

- - Le code peut rester public sans rien dire de la vie de son auteur.
- − Une base neuve est vide : il faut garder sa sauvegarde (bouton « Télécharger »).

## Suivi

- `entries.ts` reste à traiter, au choix de Cheikh : rendre le dépôt privé (le plus sûr, car
  l'historique git garde aussi ces textes), ou les sortir du code et réécrire l'historique.
