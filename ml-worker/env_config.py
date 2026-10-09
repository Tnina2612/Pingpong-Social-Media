import os
from pathlib import Path

from dotenv import load_dotenv

WORKER_DIR = Path(__file__).resolve().parent
REPOSITORY_ROOT = WORKER_DIR.parent


def load_worker_environment() -> None:
    """Load worker-specific values first, then shared server values as fallbacks."""
    environment = os.getenv("NODE_ENV", "development")
    env_filename = f".env.{environment}"
    load_dotenv(WORKER_DIR / env_filename)
    load_dotenv(REPOSITORY_ROOT / "server" / env_filename)
