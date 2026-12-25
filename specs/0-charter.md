---
title: Charte du projet CEEXFolio
status: draft
updated: 2026-12-24
source: README.md, code sur main au 2026-12-07 (PR #33), demandes du 2026-12-24
---

# Charte — CEEXFolio

> TL;DR : le portfolio de Cheikh Diack, ingénieur full-stack et designer à Dakar, qui se visite
> comme un jeu et transforme une idée floue en demande claire ; derrière, un espace privé pour
> suivre ses clients et sa propre partie, La Boussole.

## Vision

Un visiteur comprend en une minute ce que Cheikh sait faire, le voit sur de vrais projets, et
repart avec une demande déjà cadrée. Tout doit se sentir comme un jeu, sans que le décor passe
devant le contenu.

## Problème

- Un portfolio classique liste des compétences ; il ne montre ni la polyvalence, ni la façon de
  travailler.
- Les demandes de clients arrivent floues : il faut plusieurs échanges pour connaître le besoin,
  le public et le budget.
- La planification personnelle vivait dans un artefact à part, sans lien avec les demandes.

## Déjà en place

État de `main` au 2026-12-07 :

- **Public** : accueil, études de cas, services, blog avec flux RSS, contact, colophon ;
  français et anglais ; SEO (plan du site, données structurées, images de partage).
- **Demandes** : enregistrement en base, score de qualification, email de notification et accusé
  de réception, piège à robots, Turnstile et limite d'envois.
- **Coulisses** : connexion GitHub réservée à un seul compte, demandes, Cheikh 2.0, et la Boussole
  v3 (rêves, projets, tâches, publications, agenda, forces, faiblesses, plans).
- **Qualité** : ESLint strict, Vitest, Playwright et axe-core, budget JavaScript, Lighthouse,
  CodeQL, Trivy, Dependabot.

## Dans le périmètre

Chantier ouvert le 2026-12-24 :

- Le design : une copie conforme des deux artefacts, CEEXFolio pour le site public, La Boussole pour
  les Coulisses ([ADR-006](1-architecture/adr/ADR-006-les-deux-artefacts-font-foi.md)).
- Le site public devient un jeu ([FEAT-001](2-features/FEAT-001-site-public-en-jeu/spec.md)).
- Le contact devient un combat contre le flou, avec une vraie demande au bout
  ([FEAT-002](2-features/FEAT-002-combat-contre-le-flou/spec.md)).
- La Boussole, le jeu, s'installe dans les Coulisses avec sa base
  ([FEAT-003](2-features/FEAT-003-boussole-jeu/spec.md)).
- La méthode specs → code → preuve, reprise de Seetkofii
  ([ADR-001](1-architecture/adr/ADR-001-methode-specs-code-preuve.md)).

## Hors périmètre

- Une version anglaise des Coulisses et du colophon.
- Plusieurs joueurs, ou un accès aux Coulisses pour quelqu'un d'autre.
- Une application mobile : le site est la version téléphone.

## Critères de recette

1. Chaque écran de l'artefact CEEXFolio se retrouve sur le site avec 1 % de pixels d'écart au plus
   (`npm run fidelite`), et les Coulisses ont l'interface de La Boussole.
2. Chaque écran est utilisable à 360 px : aucun défilement horizontal, 44 px de zone à toucher ; sur
   le site public, aucun texte sous 12 px.
3. Chaque écran se joue au clavier, à la souris et au doigt, de jour comme de nuit.
4. axe-core ne relève aucune violation WCAG 2.2 AA.
5. Un brief envoyé depuis le combat laisse une copie dans `/coulisses/demandes`.
6. Personne d'autre que le propriétaire n'ouvre les Coulisses, la Boussole, ses images ou sa
   sauvegarde.
7. Une coupure du réseau ne fait perdre ni une réponse en cours, ni une quête.
8. Le site public ne contient aucune donnée de la Boussole, ni aucun lien vers les Coulisses.

## Écarts constatés

- `src/lib/compass/entries.ts` contient, dans un dépôt public, des contenus personnels (forces,
  faiblesses, plans) →
  [ADR-004](1-architecture/adr/ADR-004-donnees-personnelles-hors-du-code.md), question ouverte.
- Les études de cas n'ont ni rôle précis, ni année, ni captures réelles : les images des dossiers
  sont des illustrations.
- Le site promet d'effacer les demandes après 12 mois, mais rien ne le fait encore : c'est à faire à la
  main ou à programmer (FEAT-006).
- Le site n'a encore ni hébergement, ni base de production, ni clés (README, « Contact »).
- Les services, le blog, le colophon et la version anglaise n'ont plus de lien depuis les écrans du
  jeu : l'artefact n'en a pas. Leurs adresses répondent, et restent dans le plan du site.
- La feuille de style du jeu (`compass-game.css`) empile les retouches successives de l'artefact ;
  elle est à réduire → [ADR-002](1-architecture/adr/ADR-002-moteur-de-la-boussole-hors-de-react.md).

## Indicateurs de succès

À définir (question ouverte) : demandes reçues par mois, part des demandes qualifiées à 3 ou 4,
part des visiteurs qui ouvrent un projet.

## Parties prenantes

| Rôle                           | Responsable  |
| ------------------------------ | ------------ |
| Porteur, design, développement | Cheikh Diack |

## Contraintes et hypothèses

- Beaucoup de visiteurs sont sur un téléphone Android d'entrée de gamme, en 3G ou 4G variable.
- Données personnelles des demandes : loi sénégalaise n° 2008-12, conservation de 12 mois.
- Aucune origine externe : polices, icônes, images et scripts sont servis par le site (CSP).

## Jalons

1. Phases 1 à 5 du README — livrées, sauf la première vraie demande, qui attend l'hébergement.
2. Phase 6, le jeu — en revue sur la branche `refonte/jeu`.
3. Mise en ligne — à planifier.

## Questions ouvertes

- Le dépôt passe-t-il en privé, ou les contenus personnels sortent-ils du code ? — Cheikh
- Quel domaine ? L'hébergement est proposé dans
  [ADR-007](1-architecture/adr/ADR-007-production-en-conteneurs-sur-un-vps.md). — Cheikh
- Rôle, année, résultats et captures de chaque projet. — Cheikh
- La Boussole a-t-elle besoin d'un mode jour ? — Cheikh
- Services, blog, colophon : gardés et refaits en écrans du jeu (décision du 2026-12-24). Où placer leur
  entrée, et celle de la version anglaise ? — Cheikh
