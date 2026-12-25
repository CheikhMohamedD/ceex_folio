# Mise en ligne

Une étiquette `vX.Y.Z` posée sur `main` suffit : GitHub construit deux images (le site et ses
migrations), les range dans GHCR, puis demande au serveur de les récupérer. Rien n'est construit
sur le serveur. Pourquoi ce choix : [ADR-007](../specs/1-architecture/adr/ADR-007-production-en-conteneurs-sur-un-vps.md).

Ce dépôt est public : ni l'adresse du serveur, ni un secret n'y entrent. `<domaine>`, `<serveur>`
et `<dossier>` sont à remplacer sur place.

| Fichier           | Rôle                                                                                |
| ----------------- | ----------------------------------------------------------------------------------- |
| `../Dockerfile`   | Les deux images, `site` et `migrate`                                                |
| `compose.yaml`    | Le site, sa base et ses migrations sur le serveur                                   |
| `deployer.sh`     | Met une version en ligne : copie de la base, migrations, site, retour arrière sinon |
| `env.example`     | Modèle de `.env` : version en ligne et mot de passe de la base                      |
| `app.env.example` | Modèle de `app.env` : les réglages du site                                          |
| `migrate/`        | Prisma seul, à la même version que le site (la construction le vérifie)             |
| `sauvegarder.sh`  | Copie chiffrée de la base vers R2, chaque nuit                                      |
| `restaurer.sh`    | Prouve, sur un poste, qu'une copie se restaure                                      |

## Préparer le serveur, une fois

Il faut Docker avec Compose, et une entrée web Caddy déjà en service dans un conteneur.

1. **Un compte à part**, sans mot de passe, et le dossier du site :

   ```bash
   adduser --disabled-password --gecos "" deploy && usermod -aG docker deploy
   install -d -o deploy -g deploy -m 700 <dossier>
   ```

2. **Les fichiers.** Copier `compose.yaml` et `deployer.sh` dans `<dossier>`, puis `env.example` en
   `.env` et `app.env.example` en `app.env`. Remplir les deux sur le serveur, en mode 600 : les
   secrets s'y génèrent et n'en sortent pas.

3. **La clé de GitHub**, bornée à une seule commande. Dans `~deploy/.ssh/authorized_keys` :

   ```text
   restrict,command="<dossier>/deployer.sh" ssh-ed25519 AAAA… github
   ```

   Volée, elle ne pourrait que remettre en ligne une version déjà publiée ici.

4. **L'entrée web.** Créer le réseau partagé (`docker network create edge`), y brancher le conteneur
   de Caddy, puis compléter son Caddyfile. Les réglages globaux valent pour tous les sites du serveur :

   ```caddyfile
   {
     servers {
       # Les plages de https://www.cloudflare.com/ips-v4 et ips-v6, séparées par des espaces.
       trusted_proxies static <plages de Cloudflare>
       client_ip_headers Cf-Connecting-Ip
     }
   }

   <domaine> {
     encode zstd gzip
     # La vraie adresse du visiteur, avec ou sans le proxy de Cloudflare : la limite d'envois du
     # formulaire s'y fie, et un en-tête inventé par un visiteur est remplacé ici.
     request_header Cf-Connecting-Ip {client_ip}
     reverse_proxy ceexfolio:3000
   }

   www.<domaine> {
     redir https://<domaine>{uri} permanent
   }
   ```

5. **Le domaine**, chez Cloudflare : un enregistrement `A` vers le serveur, « DNS only » le temps que
   Caddy obtienne son certificat. Ensuite seulement, chiffrement « Full (strict) » puis proxy actif.

6. **L'application OAuth GitHub** de production, URL de retour
   `https://<domaine>/api/auth/callback/github`, dont les deux valeurs vont dans `app.env`.

7. **L'environnement `production`** du dépôt (Settings › Environments) :

   | Nom                  | Type     | Valeur                                                           |
   | -------------------- | -------- | ---------------------------------------------------------------- |
   | `SITE_URL`           | variable | `https://<domaine>`, sans barre finale                           |
   | `TURNSTILE_SITE_KEY` | variable | clé publique Turnstile, ou rien                                  |
   | `DEPLOY_TARGET`      | secret   | `deploy@<serveur>`                                               |
   | `DEPLOY_SSH_KEY`     | secret   | la clé privée de l'étape 3                                       |
   | `DEPLOY_KNOWN_HOSTS` | secret   | `ssh-keyscan -t ed25519 <serveur>`, empreinte vérifiée sur place |

## Mettre une version en ligne

```bash
git switch main && git pull
git tag -a v1.0.0 -m "v1.0.0" && git push origin v1.0.0
```

Le workflow « Mise en ligne » refuse une étiquette hors de `main` ou dont la CI n'est pas verte. Il
finit par ouvrir le vrai site : accueil, pages, CSP, et `/coulisses` qui doit renvoyer à `/connexion`.

- **Revenir en arrière** : Actions › Mise en ligne › Run workflow, avec la version d'avant.
- **Changer un réglage** : modifier `app.env`, puis `docker compose up -d app` dans `<dossier>`.
- **Une migration est toujours additive** : une colonne retirée du code ne quitte la base qu'à la
  version suivante. C'est ce qui rend le retour en arrière possible.

## Sauvegardes

`deployer.sh` copie la base avant chaque version, dans `copies/` (les cinq dernières). Cela protège
d'une migration ratée, pas de la perte du serveur. `sauvegarder.sh` s'en charge : chaque nuit, une
copie chiffrée part chez Cloudflare R2.

1. **La clé de chiffrement**, créée sur le poste, jamais sur le serveur. La privée va aussi dans un
   gestionnaire de mots de passe : sans elle, les copies sont illisibles.

   ```bash
   gpg --quick-gen-key "Sauvegardes CEEXFolio" default default never
   gpg --armor --export "Sauvegardes CEEXFolio" > sauvegarde-publique.asc
   ```

2. **L'espace R2** `ceexfolio-sauvegardes`, privé, avec une règle de cycle de vie qui efface les
   copies après 14 jours, et une clé « Object Read & Write » limitée à cet espace.

3. **Sur le serveur**, dans `<dossier>` : `sauvegarder.sh`, `sauvegarde-publique.asc`, et
   `sauvegarde.env` rempli à partir de son modèle. Un premier essai, puis `crontab -e` du compte
   `deploy` :

   ```text
   0 4 * * * <dossier>/sauvegarder.sh >> <dossier>/sauvegardes.log 2>&1
   ```

4. **Une fois par mois**, prouver qu'une copie se restaure, depuis le poste qui garde la clé privée :

   ```bash
   deploy/restaurer.sh ceexfolio-<date>.dump.gpg
   ```

Restaurer pour de bon, sur le serveur, le site arrêté :

```bash
docker compose exec -T db pg_restore -U ceexfolio -d ceexfolio --clean --if-exists --no-owner < copie.dump
```
