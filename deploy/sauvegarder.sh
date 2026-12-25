#!/usr/bin/env bash
# Copie la base, la chiffre et l'envoie chez Cloudflare R2. Lancé chaque nuit par cron, sur le
# serveur. La clé qui déchiffre n'y est pas : le serveur ne garde que la clé publique.
# Réglages dans sauvegarde.env (modèle : sauvegarde.env.example). Essai : deploy/restaurer.sh.
set -euo pipefail
umask 077
cd "$(dirname "$(readlink -f "$0")")"

# shellcheck source=/dev/null # écrit sur le serveur
. ./sauvegarde.env
: "${R2_ENDPOINT:?}" "${R2_BUCKET:?}" "${R2_ACCESS_KEY_ID:?}" "${R2_SECRET_ACCESS_KEY:?}"

travail="$(mktemp -d)"
trap 'rm -rf "$travail"' EXIT
nom="base/ceexfolio-$(date -u +%Y-%m-%dT%H%MZ).dump.gpg"

docker compose exec -T db pg_dump -U ceexfolio -Fc ceexfolio < /dev/null |
  gpg --batch --quiet --homedir "$travail" --trust-model always \
    --recipient-file sauvegarde-publique.asc --output "$travail/copie" --encrypt

# Les clés passent par l'entrée standard : elles n'apparaissent pas dans la liste des processus.
r2() {
  curl --config - --silent --show-error --fail --retry 3 --max-time 300 \
    --aws-sigv4 "aws:amz:auto:s3" "$@" "$R2_ENDPOINT/$R2_BUCKET/$nom" \
    <<< "user = \"$R2_ACCESS_KEY_ID:$R2_SECRET_ACCESS_KEY\""
}
r2 --upload-file "$travail/copie" --output /dev/null

# Une copie n'existe que relue : même taille chez R2 qu'ici.
taille="$(stat -c %s "$travail/copie")"
distante="$(r2 --head | tr -d '\r' | sed -n 's/^content-length: //Ip')"
if [[ "$distante" != "$taille" ]]; then
  echo "$(date -u +%FT%TZ) ÉCHEC $nom : $taille octets ici, ${distante:-aucun} chez R2" >&2
  exit 1
fi

# Facultatif : une adresse à appeler après chaque copie réussie. Son silence donne l'alerte.
if [[ -n "${SIGNAL_URL:-}" ]]; then curl -fsS --max-time 15 -o /dev/null "$SIGNAL_URL" || true; fi
echo "$(date -u +%FT%TZ) OK $nom, $taille octets"
