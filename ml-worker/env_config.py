from pathlib import Path

from dotenv import load_dotenv

WORKER_DIR = Path(__file__).resolve().parent
REPOSITORY_ROOT = WORKER_DIR.parent


def load_worker_environment() -> None:
    """Load worker-specific values first, then shared server values as fallbacks."""
    load_dotenv(WORKER_DIR / ".env")
    load_dotenv(REPOSITORY_ROOT / "server" / ".env")
