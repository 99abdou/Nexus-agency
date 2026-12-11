#!/usr/bin/env bash
set -euo pipefail

# ==============================================================================
# Restauration d'une sauvegarde chiffrée dans un environnement isolé
# Aucun e-mail réel n'est envoyé lors de la vérification post-restauration.
# Usage :
#   BACKUP_ENCRYPTION_KEY=... ./scripts/restore.sh <fichier.tar.gz.enc> <db_cible> <media_dir_cible>
# ==============================================================================

if [ "$#" -lt 3 ]; then
  echo "Usage : $0 <archive.tar.gz.enc> <nom_base_cible> <dossier_media_cible>" >&2
  exit 1
fi

ARCHIVE_ENC="$1"
TARGET_DB="$2"
TARGET_MEDIA_DIR="$3"

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_DIR="$(dirname "$SCRIPT_DIR")"

: "${BACKUP_ENCRYPTION_KEY:?BACKUP_ENCRYPTION_KEY est requis pour déchiffrer}"
PG_HOST="${PG_HOST:-localhost}"
PG_PORT="${PG_PORT:-5432}"
PG_USER="${PG_USER:-${USER:-santos}}"

WORK_DIR="$(mktemp -d)"
trap 'rm -rf "$WORK_DIR"' EXIT

# 1. Déchiffrement et extraction
openssl enc -d -aes-256-cbc -pbkdf2 -iter 100000 \
  -in "$ARCHIVE_ENC" \
  -out "$WORK_DIR/backup.tar.gz" \
  -pass env:BACKUP_ENCRYPTION_KEY

tar -xzf "$WORK_DIR/backup.tar.gz" -C "$WORK_DIR"

# 2. Restauration base isolée
psql -h "$PG_HOST" -p "$PG_PORT" -U "$PG_USER" -d postgres -v ON_ERROR_STOP=1 \
  -c "DROP DATABASE IF EXISTS \"$TARGET_DB\";" >/dev/null
psql -h "$PG_HOST" -p "$PG_PORT" -U "$PG_USER" -d postgres -v ON_ERROR_STOP=1 \
  -c "CREATE DATABASE \"$TARGET_DB\";" >/dev/null
psql -h "$PG_HOST" -p "$PG_PORT" -U "$PG_USER" -d "$TARGET_DB" -v ON_ERROR_STOP=1 \
  -f "$WORK_DIR/database.sql" >/dev/null

# 3. Restauration médias isolés
mkdir -p "$TARGET_MEDIA_DIR"
tar -xzf "$WORK_DIR/media.tar.gz" -C "$TARGET_MEDIA_DIR"

# 4. Vérification Django isolée SANS envoi d'e-mails réels
if [ -x "$PROJECT_DIR/.venv/bin/python" ]; then
  DATABASE_URL="postgres://${PG_USER}@${PG_HOST}:${PG_PORT}/${TARGET_DB}" \
  EMAIL_BACKEND="django.core.mail.backends.console.EmailBackend" \
  EMAIL_ASYNC_ENABLED="False" \
  "$PROJECT_DIR/.venv/bin/python" "$PROJECT_DIR/manage.py" check
fi

echo "Restauration isolée réussie dans la base '$TARGET_DB' et le dossier '$TARGET_MEDIA_DIR' (e-mails réels désactivés)."
