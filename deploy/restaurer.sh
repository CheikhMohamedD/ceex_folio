#!/usr/bin/env bash
# Prouve qu'une copie se restaure : la déchiffre et la recharge dans une base jetable, puis compte
# ce qu'elle contient. À lancer sur le poste qui garde la clé privée. Ne touche jamais au vrai site.
#   deploy/restaurer.sh ceexfolio-2027-01-01T0400Z.dump.gpg
set -euo pipefail
copie="${1:?fichier .dump.gpg attendu}"
base="ceexfolio-essai-$$"
trap 'docker rm -f "$base" > /dev/null 2>&1 || true' EXIT

docker run -d --name "$base" -e POSTGRES_HOST_AUTH_METHOD=trust --network none postgres:16-alpine > /dev/null
until docker exec "$base" pg_isready -q -h 127.0.0.1 -U postgres; do sleep 1; done
gpg --quiet --decrypt "$copie" |
  docker exec -i "$base" pg_restore -U postgres -d postgres --no-owner --exit-on-error
docker exec -i "$base" psql -U postgres -At -F ' : ' <<'SQL'
SELECT 'Demandes', count(*) FROM "ClientRequest"
UNION ALL SELECT 'Quêtes', count(*) FROM "CompassQuest"
UNION ALL SELECT 'Rêves', count(*) FROM "Dream"
UNION ALL SELECT 'Migrations', count(*) FROM _prisma_migrations WHERE finished_at IS NOT NULL;
SQL
echo "Copie restaurée sans erreur."
