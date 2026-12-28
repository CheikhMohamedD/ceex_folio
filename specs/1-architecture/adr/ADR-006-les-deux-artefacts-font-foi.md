---
id: ADR-006
title: Les deux artefacts sont la seule référence du design
status: accepted
date: 2026-12-24
supersedes: ADR-003
---

# ADR-006 : Les deux artefacts sont la seule référence du design

## Contexte

- Une première refonte avait traduit l'artefact CEEXFolio en design system : mêmes couleurs, mais
  des écrans réinterprétés. Le résultat ressemblait à « le site avec les couleurs de l'artefact ».
- Demande de Cheikh, le 2026-12-24 : une copie conforme. Le site public suit l'artefact CEEXFolio ;
  les Coulisses sont à l'image de La Boussole, fidèlement. Les skills de design sont écartés.

## Décision

- **L'artefact fait foi, à l'écran près** : mise en page, tailles, textes, mouvements, sons. Quand
  une règle générale (skill, habitude, préférence) le contredit, l'artefact gagne.
- **Site public** = artefact CEEXFolio. **Coulisses**, connexion comprise = La Boussole : même
  barre, mêmes parchemins, mêmes panneaux, même clavier, sur toutes leurs pages.
- **Ce que l'artefact n'a pas** (services, blog, colophon, pages des Coulisses) reprend son
  vocabulaire, sans rien ajouter à ses propres écrans.
- **La fidélité se mesure** : `npm run fidelite` compare le site à l'artefact, pixel par pixel. Au
  plus 1 % d'écart par écran.
- **Les seuls écarts admis** ne se voient pas : zone à toucher agrandie au téléphone, noms pour les
  lecteurs d'écran, adresses de page, fichiers servis par le site plutôt que par un CDN ; sur une
  fenêtre basse, le classeur défile au lieu d'être coupé.
- **Un écart se voit, et il est voulu** : dans l'en-tête, le logo remplace le nom « CEEXFOLIO » en
  toutes lettres (demande de Cheikh, le 2026-12-28). `npm run fidelite` ne le compte pas. Tout autre
  écart visible demande le même accord, et s'ajoute ici.

## Alternatives écartées

- Un design system dérivé de l'artefact (ADR-003) : chaque écran s'en éloignait un peu.
- Afficher l'artefact dans une iframe : ni référencement, ni adresses, ni base de données.

## Conséquences

- - Une question de design a une réponse vérifiable : ouvrir l'artefact.
- − Un changement de design commence par l'artefact, puis vient dans le code. L'inverse crée un écart.
- − Les Coulisses gardent les petits textes de La Boussole (10 et 11 px par endroits), sous la règle
  des 12 px du site public.
- − Les liens vers les services, le blog, le colophon et l'anglais ont quitté les écrans du jeu,
  puisque l'artefact ne les a pas. Les pages existent toujours à leur adresse.

## Suivi

- L'artefact garde le nom en toutes lettres : le jour où il est repris, y mettre aussi le logo
  (`src/lib/design/logo.ts`).
- Cheikh garde les pages sans lien, refaites en écrans du jeu (2026-12-24) : `src/app/jeu-pages.css`.
  Où placer leur entrée reste une question ouverte de la [charte](../../0-charter.md).
