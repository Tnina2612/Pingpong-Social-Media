#!/usr/bin/env bash

set -Eeuo pipefail

readonly SCRIPT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
readonly PROJECT_ROOT="$(cd -- "${SCRIPT_DIR}/.." && pwd)"
readonly DEVELOPMENT_ENV="${PROJECT_ROOT}/.env.development"

setup_only=false
if [[ "${1:-}" == "--setup-only" ]]; then
  setup_only=true
  shift
fi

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
    echo "Using existing ${destination_file#"${PROJECT_ROOT}/"}"
    return
  fi

  cp -- "${source_file}" "${destination_file}"
  echo "Created ${destination_file#"${PROJECT_ROOT}/"}"
}

set_env_value() {
  local file="$1"
  local key="$2"
  local value="$3"

  if grep -q "^${key}=" "${file}"; then
    sed -i.bak -e "s/^${key}=.*/${key}=${value}/" "${file}"
    rm -f -- "${file}.bak"
  else
    printf '\n%s=%s\n' "${key}" "${value}" >>"${file}"
  fi
}

main() {
  require_docker
  cd -- "${PROJECT_ROOT}"

  copy_if_missing "${PROJECT_ROOT}/.env.development.example" "${DEVELOPMENT_ENV}"
  copy_if_missing \
    "${PROJECT_ROOT}/server/.env.development.example" \
    "${PROJECT_ROOT}/server/.env.development"
  copy_if_missing \
    "${PROJECT_ROOT}/client/src/config/.env.development.example" \
    "${PROJECT_ROOT}/client/src/config/.env.development"
  copy_if_missing \
    "${PROJECT_ROOT}/ml-worker/.env.development.example" \
    "${PROJECT_ROOT}/ml-worker/.env.development"

  if [[ "$(uname -s)" == "Linux" ]]; then
    set_env_value "${DEVELOPMENT_ENV}" "LOCAL_UID" "$(id -u)"
    set_env_value "${DEVELOPMENT_ENV}" "LOCAL_GID" "$(id -g)"
  fi

  local -a compose_command=(docker compose --env-file "${DEVELOPMENT_ENV}")

  "${compose_command[@]}" config --quiet

  if grep -Eq "=['\"]?(your_|your-|replace_)" \
    "${PROJECT_ROOT}/server/.env.development" \
    "${PROJECT_ROOT}/client/src/config/.env.development"; then
    echo "Warning: development env files still contain placeholder credentials." >&2
  fi

  if [[ "${setup_only}" == "true" ]]; then
    echo "Development Docker configuration is ready."
    return
  fi

  exec "${compose_command[@]}" up --build "$@"
}

main "$@"
