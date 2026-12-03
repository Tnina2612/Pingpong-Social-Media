#!/usr/bin/env bash
# Reproducible API load benchmark on a throwaway database.
#
# Starts an isolated PostgreSQL (pgvector) and Redis next to the running development stack,
# loads the synthetic dataset in seed.sql, starts the API from compiled server code with the
# same 2 CPU / 2 GB limits used for the production estimate, and runs closed-loop load
# scenarios. The development database is never touched. Requires `npm run dev` to be running.
#
# Usage: scripts/bench/run.sh [options]
#   --runs N          repetitions per scenario (default 3; the summary reports the median run)
#   --concurrency N   concurrent clients (default 10)
#   --seconds N       duration of each run (default 30)
#   --dist DIR        compiled server to benchmark (default: server/dist)
#   --skip-migrate    keep the benchmark database's current schema (for before/after
#                     comparisons of a migration; combine with --keep)
#   --keep            leave the benchmark containers running (pingpong_bench_api answers on the
#                     dev network); later runs reuse the seeded data. Remove them with
#                     docker rm -f -v pingpong_bench_api pingpong_bench_pg pingpong_bench_redis
#
# Environment: BENCH_PASSWORD sets the password given to every synthetic user when seeding.
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(cd "${SCRIPT_DIR}/../.." && pwd)"

RUNS=3
CONCURRENCY=10
SECONDS_PER_RUN=30
DIST="${PROJECT_ROOT}/server/dist"
SKIP_MIGRATE=false
KEEP=false
BENCH_PASSWORD="${BENCH_PASSWORD:-bench-password-2026}"

PG=pingpong_bench_pg
REDIS=pingpong_bench_redis
API=pingpong_bench_api
DB_URL="postgresql://bench:bench@${PG}:5432/bench"

while [[ $# -gt 0 ]]; do
  case "$1" in
    --runs) RUNS="$2"; shift 2 ;;
    --concurrency) CONCURRENCY="$2"; shift 2 ;;
    --seconds) SECONDS_PER_RUN="$2"; shift 2 ;;
    --dist) DIST="$(cd "$2" && pwd)"; shift 2 ;;
    --skip-migrate) SKIP_MIGRATE=true; shift ;;
    --keep) KEEP=true; shift ;;
    -h|--help) sed -n '2,20p' "${BASH_SOURCE[0]}" | sed 's/^# \{0,1\}//'; exit 0 ;;
    *) echo "Unknown option: $1" >&2; exit 2 ;;
  esac
done

if ! NETWORK="$(docker inspect pingpong_backend --format '{{range $name, $_ := .NetworkSettings.Networks}}{{$name}}{{end}}' 2>/dev/null)"; then
  echo "The development stack is not running. Start it with: npm run dev" >&2
  exit 1
fi
IMAGE="$(docker inspect pingpong_backend --format '{{.Config.Image}}')"
[[ -f "${DIST}/src/main.js" ]] || { echo "No compiled server at ${DIST} (run npm run build in server/)" >&2; exit 1; }

RESULTS="$(mktemp -d)"
cleanup() {
  if [[ "${KEEP}" != true ]]; then
    docker rm -f -v "${API}" "${PG}" "${REDIS}" >/dev/null 2>&1 || true
  fi
  rm -rf "${RESULTS}"
}
trap cleanup EXIT

bench_psql() { docker exec -i "${PG}" psql -U bench -d bench -v ON_ERROR_STOP=1 -qtA "$@"; }

if ! docker container inspect "${PG}" >/dev/null 2>&1; then
  docker run -d --name "${PG}" --network "${NETWORK}" --cpus=2 --memory=2g --shm-size=512m \
    -e POSTGRES_USER=bench -e POSTGRES_PASSWORD=bench -e POSTGRES_DB=bench \
    pgvector/pgvector:pg16 >/dev/null
fi
if ! docker container inspect "${REDIS}" >/dev/null 2>&1; then
  docker run -d --name "${REDIS}" --network "${NETWORK}" --cpus=1 --memory=512m redis:7-alpine >/dev/null
fi
for _ in $(seq 1 60); do
  docker exec "${PG}" pg_isready -U bench -d bench >/dev/null 2>&1 && break
  sleep 1
done

if [[ "${SKIP_MIGRATE}" != true ]]; then
  if ! docker exec -e DATABASE_URL="${DB_URL}" pingpong_backend npx prisma migrate deploy \
    >"${RESULTS}/migrate.log" 2>&1; then
    cat "${RESULTS}/migrate.log" >&2
    exit 1
  fi
fi

if [[ "$(bench_psql -c 'SELECT count(*) FROM "User"')" == "0" ]]; then
  echo "Seeding the benchmark database (several minutes)..."
  hash="$(docker exec pingpong_backend node -e \
    'require("bcrypt").hash(process.argv[1], 10).then((h) => process.stdout.write(h))' "${BENCH_PASSWORD}")"
  bench_psql -c "CREATE TABLE IF NOT EXISTS tmp_hash(h text); TRUNCATE tmp_hash;"
  printf '%s\n' "${hash}" | bench_psql -c "COPY tmp_hash FROM STDIN"
  bench_psql < "${SCRIPT_DIR}/seed.sql" >/dev/null
fi

docker rm -f "${API}" >/dev/null 2>&1 || true
docker run -d --name "${API}" --network "${NETWORK}" --cpus=2 --memory=2g \
  -v "${DIST}:/app/dist:ro" \
  -v "${PROJECT_ROOT}/server/.env.development:/app/.env.development:ro" \
  -e NODE_ENV=development -e PORT=3000 -e TRUST_PROXY=true \
  -e DATABASE_URL="${DB_URL}" \
  -e REDIS_HOST="${REDIS}" -e REDIS_PORT=6379 -e REDIS_URL="redis://${REDIS}:6379" \
  -e SENTRY_NESTJS_DSN= -e SENTRY_DSN= \
  "${IMAGE}" node dist/src/main.js >/dev/null
for _ in $(seq 1 60); do
  docker logs "${API}" 2>&1 | grep -q "successfully started" && break
  sleep 1
done
docker logs "${API}" 2>&1 | grep -q "successfully started" || { docker logs --tail 30 "${API}"; exit 1; }

load() {
  docker run --rm --network "${NETWORK}" --cpus=2 \
    -v "${SCRIPT_DIR}:/bench:ro" -v "${RESULTS}:/results" \
    -e BENCH_TOKENS=/results/tokens.json -e BENCH_PASSWORD="${BENCH_PASSWORD}" \
    node:22-alpine node /bench/load.mjs "$@"
}

load login-tokens 50
for scenario in me feed-nosession feed-session-hit; do
  for run in $(seq 1 "${RUNS}"); do
    docker exec "${REDIS}" redis-cli FLUSHALL >/dev/null
    load "${scenario}" "${CONCURRENCY}" "${SECONDS_PER_RUN}" | tee -a "${RESULTS}/results.jsonl"
  done
done

echo
echo "Median of ${RUNS} run(s), ${CONCURRENCY} concurrent clients, server: ${DIST}"
node -e '
const rows = require("fs").readFileSync(process.argv[1], "utf8").trim().split("\n").map(JSON.parse);
const median = (xs) => xs.slice().sort((a, b) => a - b)[Math.floor(xs.length / 2)];
for (const scenario of [...new Set(rows.map((r) => r.scenario))]) {
  const runs = rows.filter((r) => r.scenario === scenario);
  console.log(`${scenario.padEnd(18)} ${String(median(runs.map((r) => r.rps))).padStart(7)} req/s   p50 ${String(median(runs.map((r) => r.p50))).padStart(8)} ms   p95 ${String(median(runs.map((r) => r.p95))).padStart(8)} ms`);
}' "${RESULTS}/results.jsonl"
