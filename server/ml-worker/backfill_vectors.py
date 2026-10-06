import argparse
import json
import os
from pathlib import Path

from dotenv import load_dotenv
from sentence_transformers import SentenceTransformer
from sqlalchemy import create_engine, text

load_dotenv(Path(__file__).resolve().parent.parent / ".env")

database_url = os.getenv("SQLALCHEMY_DB_URL")
if not database_url:
    raise RuntimeError("SQLALCHEMY_DB_URL is not configured")

parser = argparse.ArgumentParser()
parser.add_argument("--batch-size", type=int, default=64)
parser.add_argument("--limit", type=int)
args = parser.parse_args()

engine = create_engine(database_url)
model = SentenceTransformer("all-MiniLM-L6-v2")
processed = 0

while args.limit is None or processed < args.limit:
    remaining = args.batch_size
    if args.limit is not None:
        remaining = min(remaining, args.limit - processed)

    with engine.connect() as connection:
        posts = (
            connection.execute(
                text("""
                    SELECT id, content
                    FROM "Post"
                    WHERE status = 'PUBLISHED'
                      AND "contentVector" IS NULL
                    ORDER BY id
                    LIMIT :batch_size
                """),
                {"batch_size": remaining},
            )
            .mappings()
            .all()
        )

    if not posts:
        break

    vectors = model.encode(
        [post["content"] for post in posts],
        batch_size=args.batch_size,
        show_progress_bar=True,
    )

    with engine.begin() as connection:
        connection.execute(
            text("""
                UPDATE "Post"
                SET "contentVector" = CAST(:vector AS vector)
                WHERE id = :post_id
                  AND "contentVector" IS NULL
            """),
            [
                {
                    "post_id": post["id"],
                    "vector": json.dumps(vector.tolist()),
                }
                for post, vector in zip(posts, vectors)
            ],
        )

    processed += len(posts)
    print(f"Vectorized {processed} posts")

print(f"Backfill complete: {processed} posts vectorized")
