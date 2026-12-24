---
id: FEAT-002
title: Le combat contre le flou
status: draft
owner: "@CheikhMohamedD"
updated: 2026-12-24
related_adrs: [ADR-006]
---

# FEAT-002 : Le combat contre le flou

> TL;DR : neuf questions en forme de combat ; chaque réponse nette fait reculer le flou, une réponse
> vague le fait riposter, et un vrai brief part à la fin, par WhatsApp ou par email.

## Why

Les demandes arrivent floues (charte, « Problème »). Le combat fait préciser le besoin, le public et
le budget avant le premier échange, et laisse au visiteur un brief qu'il peut garder.

## What

### Scope

- **Combat** (`/contact/parcours`) : type de projet, objectif, public, contexte, contraintes,
  budget, délai, critère de réussite, coordonnées. Les questions facultatives se passent.
- **Riposte** : une réponse trop courte ou trop vague est refusée une fois, avec ce qui manque.
- **Récapitulatif** : chaque réponse se corrige ; « Envoyer sur WhatsApp », « Par email », copie du
  texte ou PDF. L'envoi ouvre la messagerie du visiteur ; une copie rejoint les Coulisses, avec le
  canal choisi.
- **Butin** : le brief en PDF aux couleurs du site.
- **Reprise** : les réponses restent sur l'appareil jusqu'à l'envoi.
- **Autre porte** (`/contact`) : WhatsApp, email, GitHub et LinkedIn, pour qui sait ce qu'il veut.
- **Sans JavaScript** : les neuf questions sur une seule page.

### Hors périmètre

- Pièces jointes, prise de rendez-vous, paiement.

### Interface contracts

- Server Actions de `src/features/contact/actions.ts`, ouvertes à tous : l'envoi du combat, et celui
  de la page sans JavaScript.
- Validation dans `src/features/contact/schema.ts` ; `via` vaut `whatsapp` ou `email`, et dispense de
  coordonnées puisque le visiteur écrit lui-même.
- `/contact/parcours?projet=<type>` choisit déjà le type de projet.
- Base : `ClientRequest`, plus la colonne `via`. Services : Resend et Turnstile, facultatifs.
- Limite : 5 envois par adresse IP et par heure.

### Acceptance criteria

1. **Given** un visiteur qui répond aux neuf questions, **when** il choisit WhatsApp ou l'email,
   **then** sa messagerie s'ouvre avec le brief, et la copie est en base avec son score et son canal.
2. **Given** une réponse trop vague, **when** il frappe, **then** le flou riposte, dit ce qui manque,
   et ce qu'il tape pendant la riposte n'est pas perdu.
3. **Given** le récapitulatif, **when** il corrige une réponse, **then** il revient au récapitulatif.
4. **Given** un combat commencé, **when** la page est rechargée ou quittée, **then** il reprend où il
   en était.
5. **Given** un type choisi depuis un dossier du classeur, **when** le combat s'ouvre, **then** la
   première question est déjà répondue.
6. **Given** un butin, **when** il l'enregistre, **then** le PDF porte son nom et ses réponses.
7. **Given** un robot, un captcha refusé ou trop d'envois, **when** la demande part, **then** elle est
   refusée et les réponses restent ; le brief, lui, est dans la messagerie du visiteur.
8. **Given** un visiteur sans JavaScript, **when** il envoie, **then** la demande part de la même
   façon.
9. **Given** un réseau lent, **when** il choisit son type de projet avant que le combat soit prêt,
   **then** son choix est joué dès que possible, sans second appui.

### États de l'écran

| État                 | Ce que voit l'utilisateur                                                          |
| -------------------- | ---------------------------------------------------------------------------------- |
| Première utilisation | La première question, « Question 1 sur 9 »                                         |
| Chargement           | L'écran est déjà lisible ; un choix touché trop tôt est rejoué                     |
| Presque net          | Le brief, les réponses à préciser, et par où l'envoyer                             |
| Envoi                | La messagerie s'ouvre avec le brief ; l'écran et les réponses restent              |
| Erreur               | Copie refusée ou coupée : elle repart au prochain envoi ; PDF raté : « Réessayer » |

### Sur téléphone (360 px)

Le ring occupe le haut, la question et le champ le bas ; le clavier ne cache jamais le champ actif.

## How

- `src/features/arena`, `src/features/contact`, `src/lib/contact`, `src/lib/pdf/brief.ts`.

## Open questions

- La première vraie demande attend la mise en ligne (FEAT-006). — Cheikh
- Effacement des demandes après 12 mois : promis au visiteur, pas encore programmé. — Cheikh

## Changelog

- 2026-12-24 : spec rédigée.
- 2026-12-24 : copie conforme de l'artefact (ADR-006) : envoi par WhatsApp ou email, plus de message
  direct. Seul texte changé : la mention sur les réponses dit qu'une copie est gardée 12 mois.
