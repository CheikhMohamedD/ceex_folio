---
id: ADR-005
title: Les Coulisses s'ouvrent à un seul compte GitHub, vérifié à trois niveaux
status: accepted
date: 2026-12-24
---

# ADR-005 : Les Coulisses s'ouvrent à un seul compte GitHub, vérifié à trois niveaux

## Contexte

Constat à l'adoption de la méthode : cette décision est dans le code depuis la phase 5
(2026-10-17). Une faille de contournement du proxy de Next.js, en 2025, a montré qu'un seul
contrôle ne suffit pas.

## Décision

Seul l'identifiant GitHub **numérique** `ALLOWED_GITHUB_ID` entre, vérifié :

1. par le **proxy**, avant toute page privée ;
2. par **Better Auth**, avant de créer un compte ou une session ;
3. par **`requireOwner()`**, au début de chaque page et de chaque Server Action.

Les routes dont l'adresse contient un point (images et sauvegarde de la Boussole) échappent au
proxy : elles vérifient la session elles-mêmes et répondent 404.

## Alternatives écartées

- Un mot de passe : à garder, à renouveler, à protéger des essais répétés.
- Le pseudo GitHub : il peut changer de propriétaire ; l'identifiant numérique, non.

## Conséquences

- - Sans configuration complète, personne n'entre : l'oubli d'une variable ferme, il n'ouvre pas.
- − Perdre l'accès à GitHub, c'est perdre l'accès aux Coulisses.
