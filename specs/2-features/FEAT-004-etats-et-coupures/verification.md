---
id: FEAT-004
verified: 2026-12-24
---

# Vérification — FEAT-004

> TL;DR : les huit critères sont prouvés ; l'audit avec les 38 principes Glide Studio laisse deux
> points ouverts.

| Critère                                               | Type   | Preuve                                                                                                          | Résultat |
| ----------------------------------------------------- | ------ | --------------------------------------------------------------------------------------------------------------- | -------- |
| 1. Un brief envoyé sans réseau reste, sa copie repart | auto   | `contact.spec.ts` › sans réseau, le brief reste…                                                                | pass     |
| 2. Une quête écrite sans réseau part au retour        | auto   | `coulisses-boussole.spec.ts` › sans réseau, le jeu le dit, puis enregistre au retour                            | pass     |
| 3. L'image de partage est un PNG                      | auto   | `seo.spec.ts` › chaque page partagée a son image                                                                | pass     |
| 4. Une page qui casse propose une sortie              | auto   | `errors.test.tsx` : le site en français et en anglais, un poste des Coulisses, La Boussole                      | pass     |
| 5. Supprimer une quête, puis annuler                  | auto   | `coulisses-boussole.spec.ts` › une quête s'écrit, se modifie et se supprime                                     | pass     |
| 6. Un formulaire des Coulisses garde ses champs       | auto   | `coulisses-proprietaire.spec.ts` › sans réseau, un formulaire garde ce qui est écrit ; `action-form.test.tsx`   | pass     |
| 7. Une réponse donnée trop tôt attend                 | auto   | `contact.spec.ts` › une réponse touchée avant la fin du chargement…                                             | pass     |
| 8. Base arrêtée : rien ne s'ouvre, et l'écran le dit  | manuel | PostgreSQL arrêté puis relancé sous une session ouverte, 390 px, `/coulisses/demandes` et `/coulisses/boussole` | pass     |

## Audit : skill `premium-app-design`, 38 principes Glide Studio

Les numéros sont ceux de la fiche `theglidestudio-collection`. L'apparence vient des artefacts
(ADR-006) : l'audit porte sur le comportement.

| Principes                        | Ce qui est en place                                                                      |
| -------------------------------- | ---------------------------------------------------------------------------------------- |
| p1, p2, p4 : le toucher          | L'appui se voit (`:active`), la zone répond sur 44 px, un appui trop tôt est rejoué      |
| p3 : agir avant le serveur       | Une quête change à l'écran tout de suite ; refusée, elle revient avec un message         |
| p5 : résultats pendant la frappe | La recherche du journal et des carnets filtre à chaque lettre                            |
| p7, p8 : progression             | « Question 1 sur 9 » ; la course du chargement suit le vrai chargement                   |
| p14 à p17 : ne rien perdre       | Brouillon du combat sur l'appareil, champs gardés après un refus, retour à la même fiche |
| p19, p21, p26 : garder sa place  | Glissements aimantés, CLS sous 0,03, 16 px de bord laissés au téléphone                  |
| p27 à p31 : panneaux et messages | Échap et l'extérieur ferment ; « Annuler » cinq secondes ; une seule confirmation        |
| p34 : le son                     | Muet tant que rien n'est touché ; un bouton, choix retenu                                |
| p35, p37 : le mouvement          | Tout s'arrête avec « réduire les animations » ; aucun flash blanc la nuit                |

Sans objet ici : p9, p10, p11, p12, p13, p18, p20, p22 à p25, p32, p33, p36, p38.

## Commandes exécutées (2026-12-24)

- `npm run verify -- --sans-base` : types, lint, format, construction et budget JavaScript réussis ;
  433 tests unitaires et 414 tests d'écran réussis, 0 en échec
- `npm run e2e:coulisses`, sur une base locale `_test` : 29 réussis, 0 en échec

## Réserves

- **p15, à moitié** : fermer un formulaire des Coulisses par Échap abandonne ce qui est écrit, sans
  demander. L'artefact fait de même.
- **p6** : la montée du clavier virtuel ne se mesure que sur un vrai téléphone.
