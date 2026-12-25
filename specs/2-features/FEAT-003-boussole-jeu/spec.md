---
id: FEAT-003
title: La Boussole et les Coulisses à son image
status: draft
owner: "@CheikhMohamedD"
updated: 2026-12-24
related_adrs: [ADR-002, ADR-004, ADR-005, ADR-006]
---

# FEAT-003 : La Boussole et les Coulisses à son image

> TL;DR : tout ce que fait l'artefact La Boussole se fait sur `/coulisses/boussole`, pour le
> propriétaire seul, enregistré dans sa base ; le reste des Coulisses porte la même interface.

## Why

Demande du 2026-12-24 : « que la boussole soit accessible via les coulisses, et qu'on puisse faire
tout ce qui est sur les artefacts au niveau du site ». Une seule adresse pour ses clients et sa
partie, et des données qui lui appartiennent. Puis, le même jour : « les coulisses seront à l'image de
la boussole », fidèlement.

## What

### Scope

- Les quatre pages du jeu : **Carte** (racines, identité, possibles), **Boss**, **Journal**,
  **Cheikh Core** ; un **arbre** par domaine.
- Écrire, modifier, supprimer une quête ou un boss ; suivre une quête ; annuler la dernière action.
- **Gardiens** avant d'acquérir une quête, **combats** contre les boss.
- **Toutes les Coulisses** (tableau de bord, demandes, Cheikh 2.0, carnets, connexion) reprennent la
  barre, la mer, le journal, les parchemins, les panneaux et le clavier de La Boussole.
- **Carnets** (bouton de la barre, ou de Cheikh Core au téléphone ; touche 5) : les pages rêves, tâches, publications, agenda, forces,
  faiblesses et plans, et les autres pages des Coulisses.
- **Sauvegarde** : télécharger la partie, ou la remplacer par un fichier, après confirmation.
- Le tableau de bord ouvre sur la partie en cours.

### Hors périmètre

- Un mode jour (question ouverte de la charte).
- Relier automatiquement tâches et quêtes.

### Interface contracts

- Page `/coulisses/boussole` ; les projets vont à `/coulisses/boussole/projets`, les rêves
  à `/coulisses/boussole/reves`.
- Server Actions `writeGame`, `readGame`, `restoreGame` (`src/features/compass-game/actions.ts`) :
  propriétaire seulement.
- Routes `/coulisses/boussole/partie.json` et `/coulisses/boussole/images/*` : 404 sans session.
- Validation : `src/lib/compass-game/state.ts` ; une sauvegarde pèse 1 Mo au plus.
- Base : `CompassQuest`, `CompassGuardian`, `CompassFight`, `CompassProfile`
  (migration `20261224000000_boussole_jeu`, sans toucher à l'existant).

### Acceptance criteria

1. **Given** une partie vide, **when** il restaure une sauvegarde, **then** la partie apparaît sans
   recharger ; un autre fichier est refusé avec un message.
2. **Given** une quête disponible, **when** il répond oui à son gardien, **then** elle est acquise en
   base, ses XP comptent et la suivante s'ouvre.
3. **Given** le journal, **when** il écrit, modifie ou supprime une quête, **then** le changement est
   en base et survit au rechargement.
4. **Given** un boss, **when** il l'affronte, **then** chaque quête acquise est une attaque, et le
   résultat du combat est gardé.
5. **Given** la sauvegarde téléchargée, **when** il la restaure ailleurs, **then** la partie est la
   même.
6. **Given** les carnets, **when** il en ouvre un, **then** la page s'ouvre dans l'interface du jeu,
   et « La Boussole », dans sa barre, y ramène.
7. **Given** quelqu'un d'autre, **when** il ouvre une de ces adresses, **then** il arrive sur la
   connexion, ou sur une adresse qui n'existe pas.
8. **Given** un écran de 360 px ou de 1 440 px, **when** chaque page du jeu s'affiche, **then** rien
   ne déborde et axe-core ne relève aucune violation.

### États de l'écran

| État                 | Ce que voit l'utilisateur                                                 |
| -------------------- | ------------------------------------------------------------------------- |
| Chargement           | « La Boussole », « Ta partie se charge… »                                 |
| Première utilisation | « Partie vide », avec « Restaurer » et « Nouvelle quête »                 |
| Erreur de chargement | « Ta partie n'a pas pu être chargée. Rien n'est perdu », et « Réessayer » |
| Écriture refusée     | La modification est annulée, le message propose « Réessayer »             |
| Succès               | « Partie sauvegardée » dans la barre ; « Annuler » pendant cinq secondes  |

### Sur téléphone (360 px)

Quatre onglets en bas ; glisser change de volet, de page, de boss ou de quête ; les fiches montent du
bas. La sensibilité des gestes se règle.

## How

- `src/app/(jeu)/[locale]`, `src/components/coulisses`, `src/features/compass-game`, `src/lib/compass-game`,
  `src/server/repositories/compass-game.repo.ts`, `src/app/(jeu)`.

## Open questions

- Les données de l'artefact et celles du site ne sont pas reliées : après l'import, laquelle fait
  foi ? Proposition : le site, dès sa mise en ligne. — Cheikh

## Changelog

- 2026-12-24 : spec rédigée à partir de l'artefact La Boussole.
- 2026-12-24 : toutes les Coulisses passent à son interface (ADR-006) ; projets et rêves séparés.
