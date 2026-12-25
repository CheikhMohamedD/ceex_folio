---
id: ADR-007
title: La production tourne en conteneurs sur un VPS, avec des images construites par GitHub
status: proposed
date: 2026-12-25
---

# ADR-007 : La production tourne en conteneurs sur un VPS, avec des images construites par GitHub

## Contexte

L'hébergement était la dernière question ouverte avant la mise en ligne. Cheikh a déjà un petit
serveur, qui sert un autre site derrière Caddy, et ses domaines chez Cloudflare. Le site a besoin
de Node.js 24 et d'un PostgreSQL 16 ; construire Next.js demande bien plus de mémoire que le servir.

## Décision

1. Le site et sa base tournent dans leurs propres conteneurs, sur ce serveur. Rien n'est partagé
   avec l'autre site, sauf l'entrée web. Cloudflare est devant.
2. **GitHub construit, le serveur récupère.** Une étiquette `vX.Y.Z` sur `main`, CI verte, produit
   deux images : le site, et ses migrations.
3. La clé de GitHub n'ouvre qu'une commande sur le serveur, `deploy/deployer.sh`, qui copie la base,
   migre, remplace le site et revient à la version d'avant s'il ne répond pas.
4. Les migrations sont additives : revenir en arrière ne touche jamais la base.

## Alternatives écartées

- **Vercel et une base gérée** : aucun serveur à tenir, mais un abonnement de plus, et l'offre
  gratuite exclut l'usage commercial d'un site qui reçoit des demandes de clients.
- **Cloudflare Workers** : le proxy Node, Prisma et les fichiers lus sur le disque seraient à adapter.
- **Construire sur le serveur** : une construction priverait l'autre site de processeur et de mémoire.
- **Un déploiement à chaque fusion** : une version numérotée dit ce qui est en ligne, et où revenir.

## Conséquences

- - Aucun coût de plus, et une version se reconstruit à l'identique depuis son étiquette.
- - Une clé volée ne donne pas la main sur le serveur.
- − Une seule machine : sa panne arrête les deux sites, et ses mises à jour sont à notre charge.
- - La base part chaque nuit chez Cloudflare R2, chiffrée ; la clé qui l'ouvre n'est pas sur le serveur.
- − Une alerte quand le site tombe reste à brancher.
