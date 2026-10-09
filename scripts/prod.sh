#!/usr/bin/env bash

set -Eeuo pipefail

readonly SCRIPT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
readonly PROJECT_ROOT="$(cd -- "${SCRIPT_DIR}/.." && pwd)"

setup_only=false
if [[ "${1:-}" == "--setup-only" ]]; then
  setup_only=true
  shift
fi

created_env_files=false

require_docker() {
  if ! command -v docker >/dev/null 2>&1; then
    echo "Docker is not installed or is not available in PATH." >&2
    exit 1
  fi

  if ! docker compose version >/dev/null 2>&1; then
    echo "Docker Compose v2 is required (the 'docker compose' command)." >&2
    exit 1
  fi

  if ! docker info >/dev/null 2>&1; then
    echo "The Docker daemon is not running or is not accessible." >&2
    exit 1
  fi
}

copy_if_missing() {
  local source_file="$1"
  local destination_file="$2"

  if [[ -e "${destination_file}" ]]; then
    chmod 600 "${destination_file}"
    echo "Using existing ${destination_file#"${PROJECT_ROOT}/"}"
    return
  fi

  cp -- "${source_file}" "${destination_file}"
  chmod 600 "${destination_file}"
  created_env_files=true
  echo "Created ${destination_file#"${PROJECT_ROOT}/"}"
}

require_nonempty_value() {
  local file="$1"
  local key="$2"

  if ! grep -Eq "^${key}=.+$" "${file}"; then
    echo "${file#"${PROJECT_ROOT}/"} must define a non-empty ${key}." >&2
    return 1
  fi
}

validate_production_environment() {
  local root_env="${PROJECT_ROOT}/.env.production"
  local server_env="${PROJECT_ROOT}/server/.env.production"
  local worker_env="${PROJECT_ROOT}/ml-worker/.env.production"

  if grep -Eiq \
    '(replace_with|your_(dockerhub|email|application|cloud|api|google)|example\.com|sha-abcdef0|203\.0\.113\.10)' \
    "${root_env}" "${server_env}" "${worker_env}"; then
    echo "Production env files still contain template credentials or example addresses." >&2
    echo "Replace every required placeholder before deploying." >&2
    return 1
  fi

  require_nonempty_value "${root_env}" "POSTGRES_USER"
  require_nonempty_value "${root_env}" "POSTGRES_PASSWORD"
  require_nonempty_value "${root_env}" "POSTGRES_DB"
  require_nonempty_value "${root_env}" "DOCKER_USERNAME"
  require_nonempty_value "${root_env}" "IMAGE_TAG"
  require_nonempty_value "${root_env}" "APP_DOMAIN"
  require_nonempty_value "${root_env}" "ACME_EMAIL"
  require_nonempty_value "${server_env}" "SERVER_URL"
  require_nonempty_value "${server_env}" "CLIENT_URL"
  require_nonempty_value "${server_env}" "DATABASE_URL"
  require_nonempty_value "${server_env}" "JWT_ACCESS_SECRET"
  require_nonempty_value "${server_env}" "JWT_REFRESH_SECRET"
  require_nonempty_value "${server_env}" "MEDIASOUP_ANNOUNCED_IP"
  require_nonempty_value "${worker_env}" "SQLALCHEMY_DB_URL"
  require_nonempty_value "${worker_env}" "REDIS_URL"

  if ! grep -Eq '^IMAGE_TAG=sha-[0-9a-fA-F]{7,40}$' "${root_env}"; then
    echo ".env.production IMAGE_TAG must be an immutable sha-* tag published by CI." >&2
    return 1
  fi
}

main() {
  require_docker
  cd -- "${PROJECT_ROOT}"

  copy_if_missing \
    "${PROJECT_ROOT}/.env.production.example" \
    "${PROJECT_ROOT}/.env.production"
  copy_if_missing \
    "${PROJECT_ROOT}/server/.env.production.example" \
    "${PROJECT_ROOT}/server/.env.production"
  copy_if_missing \
    "${PROJECT_ROOT}/ml-worker/.env.production.example" \
    "${PROJECT_ROOT}/ml-worker/.env.production"

  if [[ "${created_env_files}" == "true" ]]; then
    echo >&2
    echo "Production templates were created with mode 600." >&2
    echo "Fill in all three .env.production files, then run this script again." >&2
    exit 2
  fi

  validate_production_environment

  local -a compose_command=(
    docker compose
    --env-file "${PROJECT_ROOT}/.env.production"
    --file "${PROJECT_ROOT}/docker-compose.prod.yml"
  )

  "${compose_command[@]}" config --quiet

  if [[ "${setup_only}" == "true" ]]; then
    echo "Production Docker configuration is ready."
    return
  fi

  "${compose_command[@]}" pull
  exec "${compose_command[@]}" up --detach "$@"
}

main "$@"
