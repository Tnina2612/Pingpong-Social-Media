import argparse
import os

from sqlalchemy import create_engine, text

# Importing the worker loads its environment and shares its categorization rules, so
# backfilled posts are tagged exactly like newly published ones.
from worker import categorize_content, link_post_categories

database_url = os.getenv("SQLALCHEMY_DB_URL")
if not database_url:
    raise RuntimeError("SQLALCHEMY_DB_URL is not configured")

parser = argparse.ArgumentParser(
    description="Categorize published posts that have no category yet."
)
parser.add_argument("--batch-size", type=int, default=64)
parser.add_argument("--limit", type=int)
args = parser.parse_args()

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
        assigned_categories = categorize_content(post["content"]) if post["content"] else []
        if assigned_categories:
            with engine.begin() as connection:
                link_post_categories(connection, post["id"], assigned_categories)
            tagged += 1

    processed += len(posts)
    last_id = posts[-1]["id"]
    print(f"Checked {processed} posts, categorized {tagged}")

print(f"Backfill complete: {tagged} of {processed} uncategorized posts categorized")
