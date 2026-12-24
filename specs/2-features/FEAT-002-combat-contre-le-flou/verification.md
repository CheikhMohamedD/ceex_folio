---
id: FEAT-002
verified: 2026-12-24
---

# Vérification — FEAT-002

> TL;DR : le combat est prouvé de la première question à l'envoi, réseau coupé compris ; aucune vraie
> demande n'est encore partie, faute d'hébergement.

| Critère                                                     | Type | Preuve                                                                                      | Résultat               |
| ----------------------------------------------------------- | ---- | ------------------------------------------------------------------------------------------- | ---------------------- |
| 1. WhatsApp s'ouvre avec le brief, la copie est enregistrée | auto | `contact.spec.ts` › combat : neuf questions… ; `service.test.ts`                            | pass                   |
| 2. Une réponse vague est refusée, sans rien perdre          | auto | `contact.spec.ts` › combat : neuf questions, une réponse vague bloquée… ; `journey.test.ts` | pass                   |
| 3. Une correction ramène au récapitulatif                   | auto | `contact.spec.ts` › combat : neuf questions…                                                | pass                   |
| 4. Le combat reprend après un rechargement                  | auto | `contact.spec.ts` › le combat garde les réponses au rechargement…                           | pass                   |
| 5. Un dossier choisit le type de projet                     | auto | `contact.spec.ts` › un dossier du classeur choisit déjà le type de projet                   | pass                   |
| 6. Le PDF porte son nom et ses réponses                     | auto | `contact.spec.ts` › combat… ; `src/lib/pdf/brief.test.ts`                                   | pass                   |
| 7. Robot, captcha, trop d'envois : refusé, réponses gardées | auto | `service.test.ts`                                                                           | pass                   |
| 8. Sans JavaScript, neuf questions sur une page             | auto | `contact.spec.ts` › le parcours sert ses neuf questions sur une page                        | pass, envoi non rejoué |
| 9. Un choix fait trop tôt n'est pas perdu                   | auto | `contact.spec.ts` › une réponse touchée avant la fin du chargement… ; `early-tap.test.ts`   | pass                   |

## Commandes exécutées (2026-12-24)

- `npm run verify -- --sans-base` : types, lint, format, construction et budget JavaScript réussis ;
  433 tests unitaires et 414 tests d'écran réussis, 0 en échec
- `npm run e2e:coulisses`, sur une base locale `_test` : 28 réussis, 0 en échec
- Comparaison de cinq scènes du combat avec l'artefact : 0,00 à 0,21 % d'écart, sauf deux images où un
  bouton est survolé d'un seul côté (2,35 et 4,92 %)

## Réserves

- L'envoi par email et le Turnstile réel n'ont pas été essayés : il faut leurs clés.
- Sur `/contact/parcours`, Lighthouse donne 66 en performance : il compte l'attaque du flou, une
  dizaine de secondes après l'arrivée, comme l'image principale. L'écran se lit après 1,7 s.
