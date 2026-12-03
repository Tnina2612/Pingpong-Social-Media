#!/usr/bin/env bash
#
# Creates a verified, compressed PostgreSQL backup from the running Compose stack.
#
#   scripts/backup-db.sh                 # production stack (docker-compose.prod.yml)
#   scripts/backup-db.sh --dev           # development stack (docker-compose.yml)
#   scripts/backup-db.sh --output-dir /srv/pingpong-backups
#
# Database credentials are read inside the postgres container, so they never appear on
# the host command line. Dumps older than BACKUP_RETENTION_DAYS (default 14) in the
# output directory are deleted after a successful backup.
#
# Copy backups off the host (object storage, another region) and test restores regularly;
# a backup stored only on the database server does not survive losing that server.

set -Eeuo pipefail

readonly SCRIPT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
readonly PROJECT_ROOT="$(cd -- "${SCRIPT_DIR}/.." && pwd)"

environment="production"
output_dir="${PROJECT_ROOT}/backups"
retention_days="${BACKUP_RETENTION_DAYS:-14}"

while (($# > 0)); do
  case "$1" in
    --dev)
      environment="development"
      ;;
    --output-dir)
      output_dir="${2:?--output-dir requires a directory}"
      shift
      ;;
    -h | --help)
      sed -n '3,15p' "${BASH_SOURCE[0]}" | sed 's/^# \{0,1\}//'
      exit 0
      ;;
    *)
      echo "Unknown option: $1" >&2
      exit 1
      ;;
  esac
  shift
done

if ! [[ "${retention_days}" =~ ^[0-9]+$ ]]; then
  echo "BACKUP_RETENTION_DAYS must be a whole number of days." >&2
  exit 1
fi

compose_command=(docker compose --env-file "${PROJECT_ROOT}/.env.${environment}")
if [[ "${environment}" == "production" ]]; then
  compose_command+=(--file "${PROJECT_ROOT}/docker-compose.prod.yml")
fi

cd -- "${PROJECT_ROOT}"

if [[ -z "$("${compose_command[@]}" ps --status running --quiet postgres)" ]]; then
  echo "The ${environment} postgres service is not running." >&2
  exit 1
fi

umask 077
mkdir -p -- "${output_dir}"

readonly timestamp="$(date -u +%Y%m%dT%H%M%SZ)"
readonly backup_file="${output_dir}/pingpong-${environment}-${timestamp}.dump"
readonly partial_file="${backup_file}.partial"
trap 'rm -f -- "${partial_file}"' EXIT

echo "Creating ${environment} database backup..."
"${compose_command[@]}" exec -T postgres sh -c \
  'pg_dump --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" --format=custom --compress=6 --no-owner' \
  >"${partial_file}"

# A truncated or corrupt archive fails to list, so never keep an unreadable backup.
"${compose_command[@]}" exec -T postgres pg_restore --list <"${partial_file}" >/dev/null
mv -- "${partial_file}" "${backup_file}"

echo "Backup written to ${backup_file} ($(du -h -- "${backup_file}" | cut -f1))."

find "${output_dir}" -maxdepth 1 -type f -name "pingpong-${environment}-*.dump" \
  -mtime "+${retention_days}" -print -delete |
  sed 's/^/Removed expired backup: /'
