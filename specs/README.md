# Specs — CEEXFolio

> TL;DR : la spec est la source de vérité, le code l'implémente, la vérification le prouve.

| Dossier           | Contenu                                                                      |
| ----------------- | ---------------------------------------------------------------------------- |
| `0-charter.md`    | Vision, périmètre, critères de recette, écarts constatés, questions ouvertes |
| `1-architecture/` | Vue d'ensemble, stack, décisions d'architecture (`adr/ADR-XXX-<slug>.md`)    |
| `2-features/`     | Le registre (`README.md`), puis une spec et sa preuve par fonctionnalité     |
| `3-glossary.md`   | Les mots du projet et leur nom dans le code                                  |

## Règles

- Une spec par fonctionnalité : `draft` → `accepted` (tu l'as validée) → `shipped` (après la fusion).
- Une décision transverse ou coûteuse à défaire = un ADR (`proposed` → `accepted`).
- Les identifiants ne sont jamais réutilisés.
- Dates au format `YYYY-MM-DD`, liens relatifs, données fictives dans les exemples.
- Le dépôt est public : aucune quête, aucun boss, aucune fiche personnelle ici. Voir
  [ADR-004](1-architecture/adr/ADR-004-donnees-personnelles-hors-du-code.md).

## Commandes

`/spec FEAT-XXX` · `/implement FEAT-XXX` · `/verify FEAT-XXX` · `/adr "<titre>"` (plugin
`ceex-code-system`, profil dans la section « Code system » de [`CLAUDE.md`](../CLAUDE.md)).
La preuve automatique : `npm run verify`, ou `npm run verify -- --feature FEAT-XXX`.
