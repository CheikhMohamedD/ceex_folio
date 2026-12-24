---
id: FEAT-002
title: Le combat contre le flou
status: draft
owner: "@CheikhMohamedD"
updated: 2026-12-24
related_adrs: [ADR-003]
---

# FEAT-002 : Le combat contre le flou

> TL;DR : neuf questions en forme de combat ; chaque réponse nette fait reculer le flou, une réponse
> vague le fait riposter, et une vraie demande part à la fin.

## Why

Les demandes arrivent floues (charte, « Problème »). Le combat fait préciser le besoin, le public et
le budget avant le premier échange, et laisse au visiteur un brief qu'il peut garder.

## What

### Scope

- **Combat** (`/contact/parcours`) : type de projet, objectif, public, contexte, contraintes,
  budget, délai, critère de réussite, coordonnées. Les questions facultatives se passent.
- **Riposte** : une réponse trop courte ou trop vague est refusée une fois, avec ce qui manque.
- **Récapitulatif** : chaque réponse se corrige ; envoi au site, ou par email, ou par WhatsApp, ou
  copie du texte.
- **Butin** : le brief en PDF aux couleurs du site, avant ou après l'envoi.
- **Reprise** : les réponses restent sur l'appareil jusqu'à l'envoi.
- **Autre porte** (`/contact`) : le message direct, pour qui préfère écrire.
- **Sans JavaScript** : les neuf questions sur une seule page.

### Hors périmètre

- Pièces jointes, prise de rendez-vous, paiement.

### Interface contracts

- Server Actions `sendGuidedRequest` et `sendDirectRequest` (`src/features/contact/actions.ts`),
  ouvertes à tous.
- Validation `guidedRequestSchema`, `directRequestSchema` (`src/features/contact/schema.ts`).
- `/contact/parcours?projet=<type>` choisit déjà le type de projet.
- Base : `ClientRequest`, inchangée. Services : Resend et Turnstile, facultatifs.
- Limite : 5 envois par adresse IP et par heure.

### Acceptance criteria

1. **Given** un visiteur qui répond aux neuf questions, **when** il envoie, **then** la demande est en
   base avec son score, et le combat le félicite.
2. **Given** une réponse trop vague, **when** il frappe, **then** le flou riposte, dit ce qui manque,
   et ce qu'il tape pendant la riposte n'est pas perdu.
3. **Given** le récapitulatif, **when** il corrige une réponse, **then** il revient au récapitulatif.
4. **Given** un combat commencé, **when** la page est rechargée ou quittée, **then** il reprend où il
   en était.
5. **Given** un type choisi depuis un dossier du classeur, **when** le combat s'ouvre, **then** la
   première question est déjà répondue.
6. **Given** un butin, **when** il l'enregistre, **then** le PDF porte son nom et ses réponses.
7. **Given** un robot, un captcha refusé ou trop d'envois, **when** la demande part, **then** elle est
   refusée avec un message clair, et les réponses restent.
8. **Given** un visiteur sans JavaScript, **when** il envoie, **then** la demande part de la même
   façon.

### États de l'écran

| État                 | Ce que voit l'utilisateur                                          |
| -------------------- | ------------------------------------------------------------------ |
| Première utilisation | La première question, « Question 1 sur 9 »                         |
| Envoi                | Le bouton dit « Envoi en cours… » et ne part qu'une fois           |
| Erreur               | La cause et la sortie sous le récapitulatif ; les réponses restent |
| Succès               | « C'est parti », le délai de réponse, le brief à garder            |

### Sur téléphone (360 px)

Le ring occupe le haut, la question et le champ le bas ; le clavier ne cache jamais le champ actif.

## How

- `src/features/arena`, `src/features/contact`, `src/lib/contact`, `src/lib/pdf/brief.ts`.

## Open questions

- La première vraie demande attend la mise en ligne (FEAT-006). — Cheikh

## Changelog

- 2026-12-24 : spec rédigée.
