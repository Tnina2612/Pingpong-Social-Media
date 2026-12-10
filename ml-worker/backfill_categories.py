import argparse
import os

from sqlalchemy import create_engine, text

# Importing the worker loads its environment and shares its categorization rules, so
# backfilled posts are tagged exactly like newly published ones.
from worker import categorize_content, link_post_categories

# Reads Vietnamese and many other languages; the worker's default classifier only reads
# English, so non-English posts stay uncategorized. Larger and slower, so opt-in.
MULTILINGUAL_MODEL = "MoritzLaurer/mDeBERTa-v3-base-xnli-multilingual-nli-2mil7"
MULTILINGUAL_MAX_CHARS = 300

database_url = os.getenv("SQLALCHEMY_DB_URL")
if not database_url:
    raise RuntimeError("SQLALCHEMY_DB_URL is not configured")

parser = argparse.ArgumentParser(
    description="Categorize published posts that have no category yet."
)
parser.add_argument("--batch-size", type=int, default=64)
parser.add_argument("--limit", type=int)
parser.add_argument(
    "--multilingual",
    action="store_true",
    help=f"classify with {MULTILINGUAL_MODEL} instead of the worker's English model",
)
parser.add_argument(
    "--dry-run", action="store_true", help="print the categories without saving them"
)
parser.add_argument(
    "--min-confidence",
    type=float,
    help="drop categories scored below this (default: 0.25 with --multilingual, else none). "
    "Its weakest guesses are often wrong, and a wrong category shows a post to the wrong "
    "people; an uncategorized post still reaches feeds through vector matching",
)
args = parser.parse_args()
min_confidence = args.min_confidence
if min_confidence is None:
    min_confidence = 0.25 if args.multilingual else 0.0

classifier = None
if args.multilingual:
    import torch
    from transformers import pipeline

    print(f"Loading {MULTILINGUAL_MODEL}...")
    # The model is slow on CPU (it runs once per category), so use every core, score all
    # categories in one batch, and read only the opening, where a post states its topic.
    torch.set_num_threads(os.cpu_count() or 1)
    multilingual = pipeline("zero-shot-classification", model=MULTILINGUAL_MODEL, device=-1)

    def classifier(content, labels):
        return multilingual(content[:MULTILINGUAL_MAX_CHARS], labels, batch_size=len(labels))

engine = create_engine(database_url)
processed = 0
tagged = 0
# Posts the classifier leaves uncategorized stay uncategorized, so walk forward by id
# instead of re-selecting them on every batch.
last_id = ""

while args.limit is None or processed < args.limit:
    remaining = args.batch_size
    if args.limit is not None:
        remaining = min(remaining, args.limit - processed)

    with engine.connect() as connection:
        posts = (
            connection.execute(
                text("""
                    SELECT p.id, p.content
                    FROM "Post" p
                    WHERE p.status = 'PUBLISHED'
                      AND p.id > :last_id
                      AND NOT EXISTS (
                        SELECT 1 FROM "_CategoryToPost" cp WHERE cp."B" = p.id
                      )
                    ORDER BY p.id
                    LIMIT :batch_size
                """),
                {"last_id": last_id, "batch_size": remaining},
            )
            .mappings()
            .all()
        )

    if not posts:
        break

    for post in posts:
        content = post["content"]
        assigned_categories = categorize_content(content, classifier) if content else []
        assigned_categories = [
            (name, score) for name, score in assigned_categories if score >= min_confidence
        ]
        if args.dry_run:
            labels = ", ".join(f"{name} ({score:.2f})" for name, score in assigned_categories)
            snippet = " ".join((content or "").split())[:90]
            print(f"{labels or '(none)':40s} | {snippet}")
        elif assigned_categories:
            with engine.begin() as connection:
                link_post_categories(connection, post["id"], assigned_categories)
        if assigned_categories:
            tagged += 1

    processed += len(posts)
    last_id = posts[-1]["id"]
    print(f"Checked {processed} posts, categorized {tagged}")

action = "would be categorized" if args.dry_run else "categorized"
print(f"Backfill complete: {tagged} of {processed} uncategorized posts {action}")
