#!/usr/bin/env bash
#
# Restores a backup created by scripts/backup-db.sh into the running Compose stack.
#
#   scripts/restore-db.sh backups/pingpong-production-20260101T000000Z.dump
#   scripts/restore-db.sh --dev backups/pingpong-development-20260101T000000Z.dump
#
# The API and ML worker are stopped during the restore so nothing writes to the database,
# then started again. Existing objects in the target database are replaced. Take a fresh
# backup first if the current data might still be needed.

set -Eeuo pipefail

readonly SCRIPT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
readonly PROJECT_ROOT="$(cd -- "${SCRIPT_DIR}/.." && pwd)"

environment="production"
backup_file=""

while (($# > 0)); do
  case "$1" in
    --dev)
      environment="development"
      ;;
    -h | --help)
      sed -n '3,11p' "${BASH_SOURCE[0]}" | sed 's/^# \{0,1\}//'
      exit 0
      ;;
    *)
      backup_file="$1"
      ;;
  esac
  shift
done

if [[ -z "${backup_file}" || ! -f "${backup_file}" ]]; then
  echo "Usage: scripts/restore-db.sh [--dev] <backup-file.dump>" >&2
  exit 1
fi

compose_command=(docker compose --env-file "${PROJECT_ROOT}/.env.${environment}")
if [[ "${environment}" == "production" ]]; then
  compose_command+=(--file "${PROJECT_ROOT}/docker-compose.prod.yml")
fi

cd -- "${PROJECT_ROOT}"

"${compose_command[@]}" exec -T postgres pg_restore --list <"${backup_file}" >/dev/null

if [[ -t 0 ]]; then
  echo "This replaces the ${environment} database with ${backup_file}."
  read -r -p "Type 'restore ${environment}' to continue: " confirmation
  if [[ "${confirmation}" != "restore ${environment}" ]]; then
    echo "Restore cancelled."
    exit 1
  fi
elif [[ "${PINGPONG_CONFIRM_RESTORE:-}" != "${environment}" ]]; then
  echo "Non-interactive restore requires PINGPONG_CONFIRM_RESTORE=${environment}." >&2
  exit 1
fi

restart_writers() {
  "${compose_command[@]}" start backend ml-worker >/dev/null
}

echo "Stopping the API and ML worker..."
"${compose_command[@]}" stop backend ml-worker >/dev/null
trap restart_writers EXIT

echo "Restoring ${backup_file}..."
"${compose_command[@]}" exec -T postgres sh -c \
  'pg_restore --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" --clean --if-exists --no-owner --exit-on-error' \
  <"${backup_file}"

echo "Restore complete. Restarting the API and ML worker..."
