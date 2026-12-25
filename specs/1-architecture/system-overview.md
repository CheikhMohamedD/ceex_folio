---
title: Vue d'ensemble du système
status: draft
updated: 2026-12-24
related_adrs: [ADR-002, ADR-004, ADR-005, ADR-006]
---

# Vue d'ensemble

> TL;DR : une seule application Next.js (App Router) et une base PostgreSQL ; un site public
> généré à l'avance, un espace privé rendu à la demande, et un jeu isolé dans sa propre page.

## Contexte

- Deux publics : des visiteurs anonymes, et un seul propriétaire connecté par GitHub.
- Peu d'écritures : des demandes de contact, et les changements du propriétaire.
- Le site public doit rester léger et sans origine externe.

## Schéma

```mermaid
flowchart TB
  V[Visiteur] -->|HTTPS| SITE[Site public]
  O[Propriétaire] -->|session GitHub| PROXY[Proxy]
  PROXY --> COUL[Coulisses]
  PROXY --> JEU[La Boussole]
  SITE -->|Server Actions| FEAT[Logique features]
  COUL -->|Server Actions| FEAT
  JEU -->|mémoire du jeu| FEAT
  FEAT --> SERV[Accès aux données]
  SERV --> DB[(PostgreSQL)]
  SERV --> RESEND[Resend]
  SERV --> TURN[Turnstile]
```

## Composants

| Composant         | Rôle                                                                                   | Emplacement dans le code                                                 |
| ----------------- | -------------------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| Site public       | Roue des métiers, classeur, combat, services, blog, colophon                           | `src/app/(site)/[locale]`, `src/components`                              |
| Coulisses         | Connexion, tableau de bord, demandes, Cheikh 2.0, carnets ; l'interface de La Boussole | `src/app/(jeu)/[locale]`, `src/components/coulisses`                     |
| La Boussole       | Le jeu : sa page HTML, son moteur, sa mémoire                                          | `src/app/(jeu)/[locale]/coulisses/boussole`, `src/features/compass-game` |
| Proxy             | Langue des adresses, premier contrôle des pages privées                                | `src/proxy.ts`                                                           |
| Logique features  | Un dossier par usage : lectures, écritures, schémas, composants                        | `src/features/*`                                                         |
| Fonctions pures   | Calculs, formats, règles du jeu, tokens de design                                      | `src/lib`                                                                |
| Accès aux données | Le seul endroit qui touche la base, l'authentification et les services                 | `src/server`                                                             |
| PostgreSQL        | Demandes, session du propriétaire, Coulisses, partie de la Boussole                    | `prisma/schema.prisma`                                                   |
| Resend, Turnstile | Emails, et protection des formulaires (facultatifs)                                    | `src/server/email.ts`, `src/server/turnstile.ts`                         |

Les imports vont toujours vers l'intérieur : `app` → `features` → `server` → `lib`. ESLint refuse
les autres (`eslint.config.mjs`).

## Flux principaux

1. **Une demande** : le combat finit par un brief ; « Envoyer sur WhatsApp » ou « Par email » ouvre la
   messagerie du visiteur, et une copie part par la Server Action → Zod → piège, Turnstile, limite
   d'envois → base → emails. Si la copie échoue, rien n'est perdu : la demande est dans le message.
2. **Une quête** : le moteur change l'écran tout de suite → `store.ts` garde le document → Server
   Action `writeGame` → Zod → base. Refusée, elle revient en arrière ; hors ligne, elle repart au
   retour du réseau.
3. **Une partie restaurée** : fichier JSON → Zod sur tout le contenu → remplacement en une seule
   transaction.

## Transverse

- **Authentification** : un seul identifiant GitHub, vérifié à trois niveaux
  ([ADR-005](adr/ADR-005-coulisses-reservees-a-un-compte-github.md)).
- **Données personnelles** : demandes gardées 12 mois ; aucune donnée de la Boussole dans le code
  ([ADR-004](adr/ADR-004-donnees-personnelles-hors-du-code.md)).
- **Erreurs** : message sous le formulaire, retour en arrière dans le jeu, page de panne avec
  « Réessayer » pour le reste (`app/(site)/[locale]/error.tsx`, `app/global-error.tsx`).
- **Sécurité HTTP** : CSP sans origine externe (`src/lib/security/headers.ts`).

## Déploiement

Une étiquette `vX.Y.Z` → GitHub construit les images du site et des migrations → le serveur les
récupère, copie la base, migre, puis remplace le site. En conteneurs sur un VPS, derrière Caddy et
Cloudflare ([ADR-007](adr/ADR-007-production-en-conteneurs-sur-un-vps.md),
[`deploy/README.md`](../../deploy/README.md)).

## Questions ouvertes

- Prévenir quand le site ou une sauvegarde tombe : par quel service ? — Cheikh
