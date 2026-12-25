---
id: FEAT-003
verified: 2026-12-24
---

# Vérification — FEAT-003

> TL;DR : La Boussole et les Coulisses sont prouvées avec une vraie base et une session de test ; la
> connexion GitHub elle-même attend ses clés.

| Critère                                      | Type  | Preuve                                                                             | Résultat |
| -------------------------------------------- | ----- | ---------------------------------------------------------------------------------- | -------- |
| 1. Une sauvegarde se restaure sans recharger | auto  | `coulisses-boussole.spec.ts` › une partie vide propose de restaurer une sauvegarde | pass     |
| 2. Un gardien, puis la quête acquise en base | auto  | `coulisses-boussole.spec.ts` › une quête s'acquiert en répondant à son gardien…    | pass     |
| 3. Écrire, modifier, supprimer une quête     | auto  | `coulisses-boussole.spec.ts` › une quête s'écrit, se modifie et se supprime        | pass     |
| 4. Affronter un boss                         | auto  | `coulisses-boussole.spec.ts` › un boss s'affronte dans l'arène                     | pass     |
| 5. La partie téléchargée se relit            | auto  | `coulisses-boussole.spec.ts` › la partie se télécharge et se relit                 | pass     |
| 6. Les carnets, et le retour au jeu          | auto  | `coulisses-boussole.spec.ts` › les carnets mènent aux autres pages…                | pass     |
| 7. Personne d'autre n'entre                  | auto  | `coulisses.spec.ts` ; `coulisses-proprietaire.spec.ts` › un autre compte GitHub…   | pass     |
| 8. 360 et 1 440 px, axe-core                 | auto  | `coulisses-boussole.spec.ts` et `coulisses-proprietaire.spec.ts`                   | pass     |
| La Boussole est identique à l'artefact       | écran | 22 images comparées : 0,00 à 0,43 %, hors décor animé                              | pass     |
| Les Coulisses ne débordent pas sur le jeu    | auto  | `styles.test.ts` › ne touche aucun élément de La Boussole                          | pass     |

## Commandes exécutées (2026-12-24)

- `npm run verify -- --sans-base` : types, lint, format, construction et budget JavaScript réussis ;
  433 tests unitaires et 414 tests d'écran réussis, 0 en échec
- `npm run e2e:coulisses`, sur une base locale `_test` : 29 réussis, 0 en échec
- Les quatre migrations, sur une base neuve : le résultat correspond à `schema.prisma`

## Réserves

- Sur deux écrans, les braises et les circuits sont tirés au sort : l'écart y varie de 1 à 6 % d'un
  passage à l'autre, sans autre différence.
- La connexion passe par une session créée en base, comme le ferait GitHub. La vraie connexion reste à
  essayer avec les clés.
- Seul ajout visible dans La Boussole : le bouton « Carnets », et son panneau.
