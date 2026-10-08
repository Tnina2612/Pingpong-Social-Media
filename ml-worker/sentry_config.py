import os

import sentry_sdk
from sentry_sdk.integrations.redis import RedisIntegration

_initialized = False


def _sample_rate(primary_name: str, fallback_name: str, default: float) -> float:
    raw_value = os.getenv(primary_name, os.getenv(fallback_name, str(default)))
    try:
        value = float(raw_value)
    except (TypeError, ValueError):
        return default
    return value if 0 <= value <= 1 else default


def init_sentry() -> bool:
    """Initialize Sentry once for the Redis Streams ML worker process."""
    global _initialized

    if _initialized:
        return True

    dsn = os.getenv("SENTRY_REDIS_WORKER_DSN") or os.getenv("SENTRY_PYTHON_DSN")
    if not dsn:
        return False

    sentry_sdk.init(
        dsn=dsn,
        environment=os.getenv("SENTRY_ENVIRONMENT", "development"),
        release=os.getenv("SENTRY_RELEASE") or None,
        traces_sample_rate=_sample_rate(
            "SENTRY_REDIS_WORKER_TRACES_SAMPLE_RATE",
            "SENTRY_TRACES_SAMPLE_RATE",
            1.0,
        ),
        profile_session_sample_rate=_sample_rate(
            "SENTRY_REDIS_WORKER_PROFILE_SESSION_SAMPLE_RATE",
            "SENTRY_PROFILE_SESSION_SAMPLE_RATE",
            0.0,
        ),
        profile_lifecycle="trace",
        send_default_pii=False,
        enable_logs=os.getenv("SENTRY_ENABLE_LOGS", "false").lower() == "true",
        data_collection={
            "user_info": False,
            "cookies": {"mode": "off"},
            "http_headers": {"request": {"mode": "off"}},
            "http_bodies": [],
            "url_query_params": {"mode": "off"},
            "graphql": {"document": False, "variables": False},
            "gen_ai": {"inputs": False, "outputs": False},
            "database_query_data": False,
            "queues": False,
            "stack_frame_variables": False,
        },
        integrations=[RedisIntegration()],
    )
    sentry_sdk.set_tag("service", "pingpong-ml-worker")
    sentry_sdk.set_tag("messaging.system", "redis")
    sentry_sdk.set_tag("messaging.destination.name", "ml-stream")
    _initialized = True
    return True
