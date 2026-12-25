#!/usr/bin/env bash
# Met une version en ligne, sur le serveur. C'est la seule commande permise à la clé de GitHub
# (authorized_keys : restrict,command="…/deployer.sh"), qui n'envoie que le numéro de version et,
# sur l'entrée standard, un jeton de lecture du registre valable le temps du workflow.
#
#   ./deployer.sh v1.2.3 < jeton
#
# Dans l'ordre : images récupérées, base copiée, migrations, nouveau conteneur. Si le site ne
# répond pas, la version d'avant revient. Une migration, elle, ne se défait pas : elles sont additives.
set -euo pipefail
umask 077

version="${1:-${SSH_ORIGINAL_COMMAND:-}}"
if [[ ! "$version" =~ ^v[0-9]+\.[0-9]+\.[0-9]+$ ]]; then
  echo "Version refusée : attendu vX.Y.Z." >&2
  exit 2
fi

cd "$(dirname "$(readlink -f "$0")")"
exec 9> .verrou
flock -n 9 || { echo "Une mise en ligne est déjà en cours." >&2; exit 3; }

site=ghcr.io/cheikhmohamedd/ceex_folio
avant="$(sed -n 's/^CEEXFOLIO_VERSION=//p' .env)"

# Une connexion au registre jetable : rien ne reste dans ~/.docker.
DOCKER_CONFIG="$(mktemp -d)"
export DOCKER_CONFIG
trap 'rm -rf "$DOCKER_CONFIG"' EXIT
docker login ghcr.io --username github --password-stdin > /dev/null

export CEEXFOLIO_VERSION="$version"
docker compose --profile migrate pull --quiet app migrate
docker compose up -d --wait db

echo "Copie de la base avant $version"
mkdir -p copies
docker compose exec -T db pg_dump -U ceexfolio -Fc ceexfolio \
  < /dev/null > "copies/avant-$version.dump"
# shellcheck disable=SC2012 # noms écrits par ce script, sans espace
ls -1t copies/avant-*.dump | tail -n +6 | xargs -r rm --

echo "Migrations"
docker compose run --rm -T migrate < /dev/null

echo "Site $version"
if ! docker compose up -d --wait app; then
  docker compose logs --tail 50 app >&2 || true
  if [[ -n "$avant" && "$avant" != v0.0.0 && "$avant" != "$version" ]]; then
    echo "$version ne répond pas : retour à $avant" >&2
    CEEXFOLIO_VERSION="$avant" docker compose up -d --wait app
  fi
  exit 1
fi

sed -i "s/^CEEXFOLIO_VERSION=.*/CEEXFOLIO_VERSION=$version/" .env

# On garde la version en ligne et celle d'avant.
for image in "$site" "$site-migrate"; do
  while read -r ancienne; do
    [[ "$ancienne" == "$version" || "$ancienne" == "$avant" || "$ancienne" == "<none>" ]] ||
      docker image rm "$image:$ancienne" > /dev/null || true
  done < <(docker image ls "$image" --format '{{.Tag}}')
done
echo "$version est en ligne"
