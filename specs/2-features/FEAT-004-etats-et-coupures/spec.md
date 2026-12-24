---
id: FEAT-004
title: États d'interface et coupures du réseau
status: draft
owner: "@CheikhMohamedD"
updated: 2026-12-24
related_adrs: []
---

# FEAT-004 : États d'interface et coupures du réseau

> TL;DR : un audit avec le skill `premium-app-design` et les 38 principes Glide Studio ; plus aucune
> coupure ne fait perdre une réponse ou une quête, et chaque panne propose une sortie.

## Why

Les visiteurs sont souvent sur un réseau instable (charte, « Contraintes »). L'audit du 2026-12-24 a
montré que le pire moment n'était pas prévu : une coupure pendant l'envoi remplaçait la page entière
par l'erreur anglaise de Next.js.

## What

### Scope

- **Envoi d'une demande sans réseau** : un message sous le formulaire, les réponses restent, on
  renvoie du même bouton.
- **Quête écrite sans réseau** : la modification est annulée à l'écran, puis repart d'elle-même au
  retour du réseau ; la barre dit « Hors ligne ».
- **Écriture refusée** dans la Boussole : « Réessayer » dans le message.
- **Pages de panne** : une pour les pages du site, une pour la mise en page, une pour la Boussole.
- **Pages à lire** : la mer se retire, et la barre ne propose plus les flèches, qui défilent.
- **Boutons du jeu** : « Annuler » et « Supprimer la quête » répondent à nouveau à la souris.
- **Geste de retour du téléphone** : les 16 px de chaque bord ne déclenchent plus nos glissements.
- **Appui visible** : un bouton s'enfonce dès le toucher, avant toute réponse.
- **Images de partage** des projets : elles répondaient une erreur 500.

### Hors périmètre

- Lire ou écrire toute une session hors ligne (file d'attente, conflits).

### Interface contracts

- `useRequest` (`src/features/contact/use-request.ts`) entoure les deux envois ; état
  `formError: "network"`.
- `error.tsx` du site et de la Boussole, `global-error.tsx`, composant `Breakdown`.
- Base et services externes : aucun changement.

### Acceptance criteria

1. **Given** un message écrit et le réseau coupé, **when** il est envoyé, **then** l'écran dit que la
   connexion a lâché, le texte est intact, et l'envoi réussit au retour du réseau.
2. **Given** la Boussole hors ligne, **when** une quête est enregistrée, **then** le jeu dit qu'elle
   partira au retour du réseau, et elle est en base ensuite.
3. **Given** une page partagée, **when** un réseau social demande son image, **then** il reçoit un PNG.
4. **Given** une page qui casse, **when** elle s'affiche, **then** on lit ce qui s'est passé en
   français ou en anglais, avec « Réessayer » et le retour à l'accueil.
5. **Given** le formulaire d'une quête, **when** on clique « Supprimer la quête », **then** elle
   disparaît, avec « Annuler » pendant cinq secondes.

## How

- Voir [verification.md](verification.md) pour le détail de l'audit.

## Open questions

- Une heure d'usage réel sur un vrai téléphone, en 3G : le test que le code ne peut pas faire. — Cheikh

## Changelog

- 2026-12-24 : spec rédigée après l'audit.
