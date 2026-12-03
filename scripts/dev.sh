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

  if ! docker buildx version >/dev/null 2>&1; then
    echo "Note: the Docker buildx plugin is not installed, so images build with the slower" >&2
    echo "classic builder. Install it ('docker-buildx' on Arch Linux, 'docker-buildx-plugin'" >&2
    echo "on Debian/Ubuntu) for faster, cached builds." >&2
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

# Images built before the containers switched to non-root users wrote root-owned files
# (for example server/dist) into the bind-mounted source tree. The non-root containers
# cannot replace those files, so hand them back to the developer once.
repair_bind_mount_ownership() {
  [[ "$(uname -s)" == "Linux" ]] || return 0

  local uid gid
  uid="$(id -u)"
  gid="$(id -g)"

  list_foreign_paths() {
    cd -- "${PROJECT_ROOT}" &&
      find . \( -name node_modules -o -name .git -o -name .venv \) -prune -o \
        ! -uid "${uid}" -print0 2>/dev/null || true
  }

  local count
  count="$(list_foreign_paths | tr -cd '\0' | wc -c)"
  if ((count == 0)); then
    return
  fi

  echo "Restoring ownership of ${count} files created by older root containers..."
  list_foreign_paths |
    docker run --rm -i -v "${PROJECT_ROOT}:/workspace" -w /workspace redis:7-alpine \
      xargs -0 chown "${uid}:${gid}"
}

# node_modules volumes are caches that Docker fills from the image only when they are
# created. When a volume's recorded lockfile checksum is missing (older images) or no longer
# matches package-lock.json (for example after a pull), discard it so it is refilled from the
# freshly built image instead of reinstalling (and recompiling mediasoup) inside the
# container. The model cache is kept and only handed back to the developer if an older root
# image created it.
repair_dependency_volumes() {
  local uid gid project
  uid="$(id -u)"
  gid="$(id -g)"
  project="$("$@" config 2>/dev/null | sed -n 's/^name: //p' | head -n 1)"
  [[ -n "${project}" ]] || return 0

  local service source_dir volume expected recorded
  for service in backend client; do
    source_dir="client"
    [[ "${service}" == "backend" ]] && source_dir="server"
    volume="${project}_${service}_node_modules_nonroot"
    docker volume inspect "${volume}" >/dev/null 2>&1 || continue

    expected="$(sha256sum "${PROJECT_ROOT}/${source_dir}/package-lock.json" | cut -d ' ' -f 1)"
    recorded="$(docker run --rm -v "${volume}:/volume" redis:7-alpine \
      cat /volume/.package-lock.sha256 2>/dev/null | cut -d ' ' -f 1 || true)"
    if [[ "${recorded}" == "${expected}" ]]; then
      continue
    fi
    echo "Resetting ${volume}; its dependencies do not match package-lock.json..."
    "$@" rm --stop --force "${service}" >/dev/null 2>&1 || true
    docker volume rm "${volume}" >/dev/null
  done

  [[ "$(uname -s)" == "Linux" ]] || return 0
  volume="${project}_huggingface_cache_nonroot"
  if docker volume inspect "${volume}" >/dev/null 2>&1 &&
    [[ "$(docker run --rm -v "${volume}:/volume" redis:7-alpine stat -c %u /volume)" != "${uid}" ]]; then
    echo "Restoring ownership of Docker volume ${volume}..."
    docker run --rm -v "${volume}:/volume" redis:7-alpine chown -R "${uid}:${gid}" /volume
  fi
}

print_endpoints() {
  cat <<'ENDPOINTS'

Pingpong development stack is starting:
  Web app      http://localhost:5173
  API          http://localhost:3000/api   (health: /api/health, docs: /api/docs)
  PostgreSQL   localhost:5432
  Redis        localhost:6379

Follow logs with `npm run dev:logs`; stop with `npm run dev:stop`.
ENDPOINTS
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

  repair_bind_mount_ownership
  repair_dependency_volumes "${compose_command[@]}"

  local detached=false
  for argument in "$@"; do
    if [[ "${argument}" == "--detach" || "${argument}" == "-d" ]]; then
      detached=true
    fi
  done

  if [[ "${detached}" == "true" ]]; then
    "${compose_command[@]}" up --build "$@"
    print_endpoints
    return
  fi

  print_endpoints
  exec "${compose_command[@]}" up --build "$@"
}

main "$@"
