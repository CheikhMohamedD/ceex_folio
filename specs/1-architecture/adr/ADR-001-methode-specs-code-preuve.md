---
id: ADR-001
title: Méthode specs → code → preuve, vérifiée par fonctionnalité
status: accepted
date: 2026-12-24
---

# ADR-001 : Méthode specs → code → preuve, vérifiée par fonctionnalité

## Contexte

- Demande du 2026-12-24 : reprendre dans CEEXFolio la structure, les skills et la vérification de
  Seetkofii, pour un projet « robuste et qui va tenir dans le temps ».
- Le projet avait déjà une CI solide (lint, types, format, tests, budget, Lighthouse, tests sur
  PostgreSQL, analyses de sécurité), mais aucune spec, aucune trace des décisions, et des résultats
  présentés par outil : rien ne disait quelle fonctionnalité était prouvée.

## Décision

- Les specs vivent dans `specs/`, la méthode vient du plugin `ceex-code-system`, et le profil du
  projet est dans `CLAUDE.md`.
- **Un lanceur unique**, `scripts/verifier.mjs` (`npm run verify`) : correspondance des tests,
  types, lint, format, tests unitaires, construction, budget, écrans, puis Coulisses sur
  PostgreSQL. Chaque suite ne tourne qu'une fois ; ses résultats sont rangés par fonctionnalité.
- **Aucun test orphelin** : un fichier de test rattaché à aucune fonctionnalité fait échouer la
  vérification.
- La CI lance ce même script, en deux jobs (site public ; Coulisses sur PostgreSQL), et publie le
  tableau dans le résumé du job.

## Alternatives écartées

- Copier les skills de la méthode dans le dépôt : deux exemplaires finissent par diverger. Ils
  s'installent par le plugin.
- Copier le lanceur de Seetkofii tel quel : il enchaîne des scripts maison ; ici, Vitest et
  Playwright donnent déjà des rapports lisibles par une machine.
- Garder une étape de CI par outil : lisible pour l'outil, muet pour la fonctionnalité.

## Conséquences

- - Une commande dit, fonctionnalité par fonctionnalité, ce qui passe et ce qui casse.
- - Une fonctionnalité sans preuve se voit.
- − La correspondance est à tenir à jour : une ligne par nouvelle fonctionnalité.
- − La vérification complète dure plusieurs minutes, surtout les écrans.

## Suivi

- Rendre les deux jobs obligatoires avant une fusion (règle de protection de `main` sur GitHub).
