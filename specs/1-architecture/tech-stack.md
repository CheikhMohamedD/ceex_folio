---
title: Stack technique
status: draft
updated: 2026-12-24
---

# Stack technique

> TL;DR : Next.js 16, React 19, TypeScript strict, Tailwind CSS 4, Prisma 7 sur PostgreSQL 16,
> GSAP et Three.js pour le jeu, Vitest et Playwright pour la preuve.

| Domaine           | Choix                                  | Version         | Pourquoi                                                                                | ADR                                                              |
| ----------------- | -------------------------------------- | --------------- | --------------------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| Langage           | TypeScript strict                      | 6.0.3           | typescript-eslint ne lit pas encore TypeScript 7                                        |                                                                  |
| Framework         | Next.js (App Router, Cache Components) | 16.5.0          | Pages générées à l'avance et Server Actions dans un seul projet                         |                                                                  |
| Interface         | React                                  | 19.3.1          | Vient avec Next.js                                                                      |                                                                  |
| Styles            | Tailwind CSS et une feuille « jeu »    | 4.3.3           | Utilitaires pour les pages à lire ; les écrans du jeu gardent les classes des artefacts | [ADR-006](adr/ADR-006-les-deux-artefacts-font-foi.md)            |
| Langues           | next-intl                              | 4.14.9          | Messages typés, français sans préfixe                                                   |                                                                  |
| Base de données   | PostgreSQL                             | 16              | La même version en local (Docker) et en CI                                              |                                                                  |
| Accès aux données | Prisma                                 | 7.10.1          | Migrations relues à la main, client typé                                                |                                                                  |
| Authentification  | Better Auth, fournisseur GitHub        | 1.7.14          | Un seul compte, aucun mot de passe à garder                                             | [ADR-005](adr/ADR-005-coulisses-reservees-a-un-compte-github.md) |
| Validation        | Zod                                    | 4.6.7           | Le même schéma dans le navigateur et sur le serveur                                     |                                                                  |
| Mouvement         | GSAP, Lenis                            | 3.15.0, 1.3.32  | Scènes de combat et transitions, chargés après la page                                  |                                                                  |
| 3D                | Three.js                               | 0.186.1         | Carte et socle des boss, dans la Boussole seulement                                     | [ADR-002](adr/ADR-002-moteur-de-la-boussole-hors-de-react.md)    |
| PDF               | jsPDF                                  | 4.2.1           | Le brief se fait dans le navigateur, sans service                                       |                                                                  |
| Icônes            | Tabler, réduite ; lucide-react         | 3.61.0 ; 1.65.0 | Tabler pour les deux jeux, comme les artefacts ; Lucide pour les pages à lire           |                                                                  |
| Tests             | Vitest ; Playwright et axe-core        | 5.0.5 ; 1.64.1  | Règles en unitaire, parcours et accessibilité dans un vrai navigateur                   | [ADR-001](adr/ADR-001-methode-specs-code-preuve.md)              |
| Emails            | Resend, par son API HTTP               |                 | Aucune dépendance de plus                                                               |                                                                  |
| Hébergement       | à décider                              |                 | Question ouverte de la charte                                                           |                                                                  |

## Outils de développement

- `npm run verify` : toutes les vérifications, rangées par fonctionnalité.
- `npm run db:up` : PostgreSQL 16 dans Docker, port 5433.
- `python3 scripts/subset-fonts.py` : allège les polices, et réduit les icônes de la Boussole à
  celles que son moteur cite.
