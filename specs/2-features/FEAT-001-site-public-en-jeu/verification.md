---
id: FEAT-001
verified: 2026-12-24
---

# Vérification — FEAT-001

> TL;DR : les treize critères sont prouvés dans un navigateur ; restent les sons, à écouter, et un vrai
> téléphone.

| Critère                                                             | Type  | Preuve                                                                                           | Résultat |
| ------------------------------------------------------------------- | ----- | ------------------------------------------------------------------------------------------------ | -------- |
| 1. La roue mène à une fiche, à sa propre adresse                    | auto  | `jeu.spec.ts` › la roue mène à un métier, et de métier en métier                                 | pass     |
| 2. Métier voisin aux flèches ou d'un glissement                     | auto  | `jeu.spec.ts` › la roue mène à un métier… ; un glissé du doigt passe à l'écran suivant           | pass     |
| 3. Le classeur ouvre un dossier qui se partage                      | auto  | `jeu.spec.ts` › le classeur ouvre un dossier… ; `seo.spec.ts` › chaque page partagée a son image | pass     |
| 4. 360 px : ni débordement, ni zone sous 44 px, ni texte sous 12 px | auto  | `mise-en-page.spec.ts`, sur chaque page                                                          | pass     |
| 5. Aucune violation WCAG 2.2 AA, de jour et de nuit                 | auto  | `accessibilite.spec.ts`, sur chaque page                                                         | pass     |
| 6. « Réduire les animations »                                       | auto  | `jeu.spec.ts` › avec « réduire les animations »…                                                 | pass     |
| 7. Le chargement et la rencontre ne reviennent pas                  | auto  | `jeu.spec.ts` › le chargement, puis Cheikh se présente et retient le prénom                      | pass     |
| 8. Copie conforme : 1 % d'écart au plus                             | écran | `npm run fidelite`, 24 images : de 0,01 à 0,32 %                                                 | pass     |
| 9. Sans JavaScript, tout se lit                                     | auto  | `jeu.spec.ts` › tout le contenu est lisible                                                      | pass     |
| 10. Une offre mène au combat, type de projet déjà choisi            | auto  | `pages.spec.ts` › les services se choisissent, puis mènent au combat déjà commencé               | pass     |
| 11. Services au clavier : ← → et Échap                              | auto  | `pages.spec.ts` › au clavier, les flèches changent de service…                                   | pass     |
| 12. Une adresse par intercalaire du colophon                        | auto  | `pages.spec.ts` › le colophon : un intercalaire à la fois…                                       | pass     |
| 13. Un blog sans article le dit                                     | auto  | `pages.spec.ts` › le blog vide le dit, et propose la suite                                       | pass     |

## Commandes exécutées (2026-12-24)

- `npm run verify -- --sans-base` : types, lint, format, construction et budget JavaScript réussis ;
  356 tests unitaires et 426 tests d'écran réussis, 0 en échec
- `npm run e2e:coulisses`, sur une base locale `_test` : 29 réussis, 0 en échec
- `npm run fidelite` : tout est sous 1 %
- `npm run lighthouse` : performance de 94 à 98 sur cinq pages, accessibilité 100

## Réserves

- Aucun article n'est publié. Le classeur du blog a été regardé avec 1, 4 et 12 articles d'essai, retirés
  ensuite ; les tests ne couvrent que le blog vide.
- Les sons n'ont été écoutés par personne en conditions réelles.
- Téléphone émulé (Chromium, 360 et 390 px). Ni Safari, ni vrai Android.
- `npm run fidelite` compare six écrans au repos, sans animation. Les mouvements ont été comparés à
  l'œil.
- Lighthouse ralentit réellement le réseau (`devtools`) ; avec l'estimation par défaut, l'accueil est
  à 88 ou 90.
