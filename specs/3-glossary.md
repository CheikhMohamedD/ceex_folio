# Glossaire

> TL;DR : les mots du projet, tels qu'ils apparaissent dans l'interface et dans le code.

## Le site public

| Terme         | Dans le code                          | Définition                                                                         |
| ------------- | ------------------------------------- | ---------------------------------------------------------------------------------- |
| Métier        | `Craft`, `CRAFT_SLUGS`                | Un des sept savoir-faire de Cheikh ; chacun a sa tenue, ses outils et ses projets. |
| Roue          | `features/crafts`, `lib/game/dial.ts` | L'accueil : les sept métiers autour de Cheikh.                                     |
| Classeur      | `features/binder`                     | La page Projets : des dossiers cartonnés empilés.                                  |
| Dossier       | `ProjectSlug`, `content/projects`     | Une étude de cas, ouverte depuis le classeur.                                      |
| Le flou       | `fog`, `Draft.vague`                  | L'adversaire du combat : ce qui reste imprécis dans une demande.                   |
| Combat, arène | `features/arena`                      | Neuf questions pour cadrer un projet ; chaque réponse nette fait reculer le flou.  |
| Riposte       | `countered`                           | Une réponse trop vague : le flou frappe et dit ce qui manque.                      |
| Butin, brief  | `lib/pdf/brief.ts`                    | Le résumé du projet, à garder en PDF.                                              |
| Canal         | `via`                                 | Par où le visiteur a envoyé son brief : WhatsApp ou email.                         |
| Mer           | `components/game/sea.tsx`             | Le décor de circuits au pied des pages.                                            |
| Rencontre     | `features/intro`                      | Le dialogue avec Cheikh, à la première visite.                                     |
| Réplique      | `components/game/scene.tsx`           | Un écran qui ne dit qu'une chose : demande reçue, adresse inconnue, panne.         |
| Intercalaire  | `features/colophon/dividers.tsx`      | Un chapitre du colophon ; un seul est ouvert à la fois.                            |

## Les Coulisses

| Terme        | Dans le code              | Définition                                                                  |
| ------------ | ------------------------- | --------------------------------------------------------------------------- |
| Propriétaire | `Owner`, `requireOwner()` | Le seul compte qui entre dans les Coulisses.                                |
| Demande      | `ClientRequest`           | La copie d'un brief envoyé, avec son canal, un statut et un score de 0 à 4. |
| Cheikh 2.0   | `features/cheikh-2-0`     | Le générateur de prompt, le sas des projets et la feuille de route.         |
| Carnets      | `COMPASS_TABS`            | Projets, rêves, tâches, publications, agenda, forces, faiblesses, plans.    |

## La Boussole, le jeu

| Terme       | Dans le code                       | Définition                                                                          |
| ----------- | ---------------------------------- | ----------------------------------------------------------------------------------- |
| Partie      | `GameState`                        | Tout l'état du jeu : quêtes, gardiens, combats, fiche.                              |
| Domaine     | `DOMAINS`, `CompassQuest.domain`   | Un des onze pans de vie ; un arbre par domaine.                                     |
| Quête       | `CompassQuest` (`QUEST`), `k: "q"` | Une action à acquérir ; taille rapide, chantier ou projet.                          |
| Boss        | `CompassQuest` (`BOSS`), `k: "b"`  | Un grand objectif, à court, moyen ou long terme ; ses prérequis sont ses boucliers. |
| Prérequis   | `requires`, `pre`                  | Les quêtes à acquérir avant une autre.                                              |
| Acquérir    | `doneAt`, `fait`                   | Terminer une quête : ses XP comptent, la suivante s'ouvre.                          |
| Gardien     | `CompassGuardian`                  | Les questions posées avant d'acquérir une quête.                                    |
| Combat      | `CompassFight`                     | Les essais contre un boss, et la meilleure part de vie retirée.                     |
| Cheikh Core | `CompassProfile` (`core`)          | La fiche du joueur : niveau, reliques, exploits.                                    |
| Sauvegarde  | `SaveFile`, `partie.json`          | La partie entière dans un fichier, à télécharger ou à restaurer.                    |
