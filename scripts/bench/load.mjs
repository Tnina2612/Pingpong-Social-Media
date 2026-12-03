// Closed-loop HTTP load generator for the benchmark API.
// Each request carries a unique X-Forwarded-For so the per-IP throttler (60 req/min) does not
// cap throughput; the benchmark API runs with TRUST_PROXY=true, like production behind a proxy.
//
// Usage (normally via scripts/bench/run.sh): node load.mjs <scenario> [concurrency] [seconds]
// Scenarios: health | me | feed-nosession | feed-session-hit | feed-session-miss | login-tokens
import { existsSync, readFileSync, writeFileSync } from "node:fs";

const API = process.env.API ?? "http://pingpong_bench_api:3000/api";
const TOKENS_FILE = process.env.BENCH_TOKENS ?? "/bench/tokens.json";
const [scenario, concurrencyArg = "10", secondsArg = "20"] = process.argv.slice(2);
const concurrency = Number(concurrencyArg);
const durationMs = Number(secondsArg) * 1000;

let ipCounter = 0;
const nextIp = () => {
  ipCounter += 1;
  return `10.${(ipCounter >> 16) & 255}.${(ipCounter >> 8) & 255}.${ipCounter & 255}`;
};

const request = async (path, { token, method = "GET", body } = {}) => {
  const headers = { "X-Forwarded-For": nextIp() };
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body) headers["Content-Type"] = "application/json";
  const started = performance.now();
  const res = await fetch(API + path, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  return { status: res.status, ms: performance.now() - started, text };
};

const percentile = (sorted, p) =>
  sorted[Math.min(sorted.length - 1, Math.floor((p / 100) * sorted.length))];

async function loginTokens(count) {
  const tokens = [];
  for (let i = 1; i <= count; i += 1) {
    const res = await request("/auth/login", {
      method: "POST",
      body: { email: `bench${i}@bench.test`, password: process.env.BENCH_PASSWORD },
    });
    if (res.status >= 300)
      throw new Error(`login bench${i} failed: ${res.status} ${res.text.slice(0, 120)}`);
    tokens.push(JSON.parse(res.text).accessToken);
  }
  writeFileSync(TOKENS_FILE, JSON.stringify(tokens));
  console.log(`logged in ${tokens.length} users`);
}

async function run() {
  if (scenario === "login-tokens") return loginTokens(Number(concurrencyArg));
  const tokens = existsSync(TOKENS_FILE) ? JSON.parse(readFileSync(TOKENS_FILE, "utf8")) : [];
  const sessionIds = tokens.map((_, i) => `bench-session-${i}-${Date.now()}`);

  const pathFor = (userIndex, iteration) => {
    switch (scenario) {
      case "health":
        return "/health";
      case "me":
        return "/users/me";
      case "feed-nosession":
        return "/posts?page=1";
      case "feed-session-hit":
        // Same session and page every time: after the first request it is a cached page.
        return `/posts?page=1&sessionId=${sessionIds[userIndex]}`;
      case "feed-session-miss":
        // A new session every time: always builds and stores a fresh page.
        return `/posts?page=1&sessionId=fresh-${userIndex}-${iteration}-${Date.now()}`;
      default:
        throw new Error(`unknown scenario ${scenario}`);
    }
  };

  // Prime the session cache once per user so the "hit" scenario measures steady state.
  if (scenario === "feed-session-hit") {
    await Promise.all(tokens.map((token, i) => request(pathFor(i, 0), { token })));
  }

  const latencies = [];
  const statuses = {};
  const deadline = performance.now() + durationMs;
  let iteration = 0;
  const worker = async (workerIndex) => {
    while (performance.now() < deadline) {
      iteration += 1;
      const userIndex = (workerIndex + iteration) % Math.max(tokens.length, 1);
      const res = await request(pathFor(userIndex, iteration), { token: tokens[userIndex] });
      statuses[res.status] = (statuses[res.status] ?? 0) + 1;
      if (res.status < 400) latencies.push(res.ms);
    }
  };
  const started = performance.now();
  await Promise.all(Array.from({ length: concurrency }, (_, i) => worker(i)));
  const elapsed = (performance.now() - started) / 1000;
  latencies.sort((a, b) => a - b);
  const result = {
    scenario,
    concurrency,
    seconds: Number(elapsed.toFixed(1)),
    requests: latencies.length,
    rps: Number((latencies.length / elapsed).toFixed(1)),
    p50: Number(percentile(latencies, 50).toFixed(1)),
    p95: Number(percentile(latencies, 95).toFixed(1)),
    p99: Number(percentile(latencies, 99).toFixed(1)),
    mean: Number((latencies.reduce((a, b) => a + b, 0) / latencies.length).toFixed(1)),
    statuses,
  };
  console.log(JSON.stringify(result));
}

run().catch((error) => {
  console.error("FAIL", error.message);
  process.exit(1);
});
