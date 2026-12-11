#!/usr/bin/env bash
set -euo pipefail

# ==============================================================================
# Sauvegarde quotidienne chiffrée de PostgreSQL et des médias NEXUS Agency
# Prérequis : DATABASE_URL, BACKUP_ENCRYPTION_KEY, BACKUP_DEST_DIR (hors serveur)
# ==============================================================================

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_DIR="$(dirname "$SCRIPT_DIR")"

if [ -f "$PROJECT_DIR/.env" ]; then
  set -a
  # shellcheck disable=SC1091
  source "$PROJECT_DIR/.env"
  set +a
fi

: "${DATABASE_URL:?DATABASE_URL est requis}"
: "${BACKUP_ENCRYPTION_KEY:?BACKUP_ENCRYPTION_KEY est requis pour chiffrer la sauvegarde}"
BACKUP_DEST_DIR="${BACKUP_DEST_DIR:-$PROJECT_DIR/backups_external}"
MEDIA_DIR="${MEDIA_DIR:-$PROJECT_DIR/media}"
TIMESTAMP="$(date -u +%Y%m%d_%H%M%SZ)"
WORK_DIR="$(mktemp -d)"

alerter_echec() {
  local msg="ÉCHEC sauvegarde NEXUS ($TIMESTAMP) : $1"
  echo "$msg" >&2
  if [ -n "${BACKUP_ALERT_WEBHOOK:-}" ]; then
    curl -fsS -X POST -H 'Content-Type: application/json' \
      -d "{\"text\":\"$msg\"}" "$BACKUP_ALERT_WEBHOOK" >/dev/null 2>&1 || true
  fi
  rm -rf "$WORK_DIR"
  exit 1
}

trap 'alerter_echec "Interruption ou erreur inattendue ligne $LINENO"' ERR

mkdir -p "$BACKUP_DEST_DIR"

# 1. Dump PostgreSQL
pg_dump "$DATABASE_URL" --no-owner --no-acl -F p -f "$WORK_DIR/database.sql"

# 2. Archive des médias (si le dossier existe)
if [ -d "$MEDIA_DIR" ]; then
  tar -czf "$WORK_DIR/media.tar.gz" -C "$(dirname "$MEDIA_DIR")" "$(basename "$MEDIA_DIR")"
else
  mkdir -p "$WORK_DIR/empty_media"
  tar -czf "$WORK_DIR/media.tar.gz" -C "$WORK_DIR" empty_media
fi

# 3. Empaquetage + Chiffrement AES-256-CBC (PBKDF2)
ARCHIVE_TAR="$WORK_DIR/nexus_backup_${TIMESTAMP}.tar.gz"
ARCHIVE_ENC="$BACKUP_DEST_DIR/nexus_backup_${TIMESTAMP}.tar.gz.enc"

tar -czf "$ARCHIVE_TAR" -C "$WORK_DIR" database.sql media.tar.gz
openssl enc -aes-256-cbc -salt -pbkdf2 -iter 100000 \
  -in "$ARCHIVE_TAR" \
  -out "$ARCHIVE_ENC" \
  -pass env:BACKUP_ENCRYPTION_KEY

# 4. Optionnel : copie vers un stockage S3/R2 externe si configuré
if [ -n "${BACKUP_S3_URI:-}" ] && command -v aws >/dev/null 2>&1; then
  aws s3 cp "$ARCHIVE_ENC" "${BACKUP_S3_URI%/}/nexus_backup_${TIMESTAMP}.tar.gz.enc"
fi

rm -rf "$WORK_DIR"
echo "Sauvegarde chiffrée réussie : $ARCHIVE_ENC"
