"""
Seeds persona accounts and many published posts for every feed category, so topic-based
recommendations have real content to work with in development.

Every post is written from seed_topic_content.py (short posts) or seed_long_content.py
(detailed posts), gets its category as ground truth, and is
embedded with the same model the worker uses, so it is immediately visible to category
matching and vector recommendations without waiting for the ML queue. Personas also like,
comment on, and befriend each other around shared topics, which gives the ranking real
engagement and gives community detection a graph to cluster.

IDs are derived from names, so running the script again adds nothing new, and --reset
removes exactly what it created (accounts cascade to their posts, likes and comments).

    python seed_topic_posts.py                  # seed with the defaults
    python seed_topic_posts.py --per-category 80 --days 21
    python seed_topic_posts.py --reset          # remove the seeded accounts and posts
"""

import argparse
import json
import math
import os
import random
import uuid
from datetime import datetime, timedelta, timezone

from env_config import load_worker_environment
from sqlalchemy import create_engine, text

from seed_long_content import LONG_POSTS
from seed_topic_content import (
    GENERALISTS,
    GENERIC_COMMENTS,
    GENERIC_FRAMES,
    SECONDARY_CATEGORIES,
    TOPICS,
)

load_worker_environment()

SEED_NAMESPACE = uuid.UUID("6f1c2a0e-6d43-4b8e-9a51-7c3f0b9e2d14")
CATEGORY_FRAME_SHARE = 0.7
TAIL_PROBABILITY = 0.5
OWN_TOPIC_INTERACTION_SHARE = 0.8


def seed_id(kind: str, *parts: str) -> str:
    return str(uuid.uuid5(SEED_NAMESPACE, ":".join([kind, *parts])))


def utc_now() -> datetime:
    # Prisma stores DateTime as UTC without a time zone.
    return datetime.now(timezone.utc).replace(tzinfo=None)


def build_users():
    users = {}
    for category, topic in TOPICS.items():
        for persona in topic["personas"]:
            users[persona["username"]] = persona["topics"]
    for persona in GENERALISTS:
        users[persona["username"]] = persona["topics"]

    return [
        {
            "id": seed_id("user", username),
            "username": username,
            "topics": topics,
            "bio": f"Posting about {', '.join(topics[:-1])} and {topics[-1]}."
            if len(topics) > 1
            else f"Posting about {topics[0]}.",
        }
        for username, topics in users.items()
    ]


def write_post_texts(rng: random.Random, category: str, count: int):
    """Returns `count` distinct posts for the category, spreading subjects evenly."""
    topic = TOPICS[category]
    texts = []
    seen = set()
    used_pairs = set()
    rounds = math.ceil(count / len(topic["subjects"])) + 2

    for _ in range(rounds):
        subjects = topic["subjects"][:]
        rng.shuffle(subjects)
        for subject in subjects:
            if len(texts) >= count:
                return texts
            frames = topic["frames"] if rng.random() < CATEGORY_FRAME_SHARE else GENERIC_FRAMES
            options = [frame for frame in frames if (subject, frame) not in used_pairs]
            if not options:
                options = [
                    frame
                    for frame in topic["frames"] + GENERIC_FRAMES
                    if (subject, frame) not in used_pairs
                ]
            if not options:
                continue
            frame = rng.choice(options)
            used_pairs.add((subject, frame))
            body = frame.format(s=subject)
            if rng.random() < TAIL_PROBABILITY:
                body = f"{body} {rng.choice(topic['tails'])}"
            if body in seen:
                continue
            seen.add(body)
            texts.append(body)

    return texts


def build_posts(rng: random.Random, users, per_category: int, days: int):
    by_username = {user["username"]: user for user in users}
    now = utc_now()
    posts = []

    for category, topic in TOPICS.items():
        personas = [by_username[p["username"]] for p in topic["personas"]]
        generalists = [by_username[g["username"]] for g in GENERALISTS if category in g["topics"]]

        for index, body in enumerate(write_post_texts(rng, category, per_category)):
            pool = generalists if generalists and rng.random() < 0.2 else personas
            author = rng.choice(pool)
            categories = [category]
            secondary = SECONDARY_CATEGORIES.get(category)
            if secondary and rng.random() < secondary[1]:
                categories.append(secondary[0])

            posts.append(
                {
                    "id": seed_id("post", category, str(index)),
                    "authorId": author["id"],
                    "content": body,
                    "categories": categories,
                    "createdAt": now - timedelta(seconds=rng.uniform(0, days * 24 * 60 * 60)),
                }
            )

    return posts


def build_long_posts(rng: random.Random, users, days: int):
    """The detailed posts from seed_long_content.py, each written by one of its topic's personas."""
    by_username = {user["username"]: user for user in users}
    now = utc_now()
    posts = []
    for category, bodies in LONG_POSTS.items():
        personas = [by_username[p["username"]] for p in TOPICS[category]["personas"]]
        for index, body in enumerate(bodies):
            posts.append(
                {
                    "id": seed_id("long-post", category, str(index)),
                    "authorId": rng.choice(personas)["id"],
                    "content": body,
                    "categories": [category],
                    "createdAt": now - timedelta(seconds=rng.uniform(0, days * 24 * 60 * 60)),
                }
            )
    return posts


def pick_interactions(rng: random.Random, user, posts, count: int):
    """Mostly posts in the user's topics, some from elsewhere, never the user's own."""
    others = [post for post in posts if post["authorId"] != user["id"]]
    in_topic = [post for post in others if set(post["categories"]) & set(user["topics"])]
    off_topic = [post for post in others if not set(post["categories"]) & set(user["topics"])]

    own_count = min(len(in_topic), round(count * OWN_TOPIC_INTERACTION_SHARE))
    chosen = rng.sample(in_topic, own_count)
    chosen += rng.sample(off_topic, min(len(off_topic), count - own_count))
    return chosen


def after(rng: random.Random, start: datetime) -> datetime:
    return start + (utc_now() - start) * rng.uniform(0.05, 0.95)


def build_engagement(rng: random.Random, users, posts, likes_per_user: int, comments_per_user: int):
    likes, comments = [], []

    for user in users:
        for post in pick_interactions(rng, user, posts, likes_per_user):
            likes.append(
                {
                    "id": seed_id("like", user["id"], post["id"]),
                    "userId": user["id"],
                    "postId": post["id"],
                    "createdAt": after(rng, post["createdAt"]),
                }
            )

        for index, post in enumerate(pick_interactions(rng, user, posts, comments_per_user)):
            pool = TOPICS[post["categories"][0]]["comments"] + GENERIC_COMMENTS
            created_at = after(rng, post["createdAt"])
            comments.append(
                {
                    "id": seed_id("comment", user["id"], post["id"], str(index)),
                    "authorId": user["id"],
                    "postId": post["id"],
                    "content": rng.choice(pool),
                    "createdAt": created_at,
                }
            )

    return likes, comments


def build_friendships(rng: random.Random, users, per_user: int):
    pairs = set()
    for user in users:
        peers = [
            other
            for other in users
            if other["id"] != user["id"] and set(other["topics"]) & set(user["topics"])
        ]
        for friend in rng.sample(peers, min(per_user, len(peers))):
            # One row per pair, whichever of the two picked the other.
            pairs.add(tuple(sorted((user["id"], friend["id"]))))

    now = utc_now()
    return [
        {
            "id": seed_id("friendship", requester, receiver),
            "requesterId": requester,
            "receiverId": receiver,
            "createdAt": now - timedelta(days=rng.uniform(1, 60)),
        }
        for requester, receiver in sorted(pairs)
    ]


def ensure_categories(conn):
    conn.execute(
        text('INSERT INTO "Category" (id, name) VALUES (:id, :name) ON CONFLICT (name) DO NOTHING'),
        [{"id": str(uuid.uuid4()), "name": name} for name in TOPICS],
    )
    rows = conn.execute(text('SELECT id, name FROM "Category"')).fetchall()
    return {name: category_id for category_id, name in rows}


def reset(engine, users):
    ids = [user["id"] for user in users]
    with engine.begin() as conn:
        deleted = conn.execute(
            text('DELETE FROM "User" WHERE id = ANY(:ids)'), {"ids": ids}
        ).rowcount
    print(f"Removed {deleted} seeded accounts with their posts, likes, comments and friendships")


def seed(engine, users, posts, likes, comments, friendships):
    from sentence_transformers import SentenceTransformer

    print(f"Embedding {len(posts)} posts...")
    model = SentenceTransformer("all-MiniLM-L6-v2")
    vectors = model.encode([post["content"] for post in posts], batch_size=64)
    now = utc_now()

    with engine.begin() as conn:
        category_ids = ensure_categories(conn)

        conn.execute(
            text("""
                INSERT INTO "User"
                  (id, email, username, password, bio, "isActivated", "selectedCategories",
                   "createdAt", "updatedAt", "lastSeen")
                VALUES
                  (:id, :email, :username, :password, :bio, true, :topics,
                   :created_at, :created_at, :created_at)
                ON CONFLICT (id) DO NOTHING
            """),
            [
                {
                    "id": user["id"],
                    "email": f"{user['username']}@example.com",
                    "username": user["username"],
                    # Not a bcrypt hash, so nobody can sign in to a seeded persona.
                    "password": f"!seed-{uuid.uuid4().hex}",
                    "bio": user["bio"],
                    "topics": user["topics"],
                    "created_at": now - timedelta(days=90),
                }
                for user in users
            ],
        )

        conn.execute(
            text("""
                INSERT INTO "Post"
                  (id, "authorId", content, "contentVector", status, "createdAt", "updatedAt")
                VALUES
                  (:id, :author_id, :content, CAST(:vector AS vector), 'PUBLISHED',
                   :created_at, :created_at)
                ON CONFLICT (id) DO NOTHING
            """),
            [
                {
                    "id": post["id"],
                    "author_id": post["authorId"],
                    "content": post["content"],
                    "vector": json.dumps(vector.tolist()),
                    "created_at": post["createdAt"],
                }
                for post, vector in zip(posts, vectors)
            ],
        )

        conn.execute(
            text('INSERT INTO "_CategoryToPost" ("A", "B") VALUES (:A, :B) ON CONFLICT DO NOTHING'),
            [
                {"A": category_ids[name], "B": post["id"]}
                for post in posts
                for name in post["categories"]
            ],
        )

        if friendships:
            conn.execute(
                text("""
                    INSERT INTO "Friendship" (id, "requesterId", "receiverId", status, "createdAt")
                    VALUES (:id, :requesterId, :receiverId, 'ACCEPTED', :createdAt)
                    ON CONFLICT DO NOTHING
                """),
                friendships,
            )

        if likes:
            conn.execute(
                text("""
                    INSERT INTO "Like" (id, "userId", "postId", "targetType", "createdAt")
                    VALUES (:id, :userId, :postId, 'POST', :createdAt)
                    ON CONFLICT DO NOTHING
                """),
                likes,
            )

        if comments:
            conn.execute(
                text("""
                    INSERT INTO "Comment" (id, "authorId", "postId", content, "createdAt", "updatedAt")
                    VALUES (:id, :authorId, :postId, :content, :createdAt, :createdAt)
                    ON CONFLICT DO NOTHING
                """),
                comments,
            )


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawTextHelpFormatter)
    parser.add_argument("--per-category", type=int, default=50, help="posts per category (max 400)")
    parser.add_argument("--days", type=int, default=14, help="spread posts over this many days")
    parser.add_argument("--likes-per-user", type=int, default=30)
    parser.add_argument("--comments-per-user", type=int, default=8)
    parser.add_argument("--friends-per-user", type=int, default=3)
    parser.add_argument("--random-seed", type=int, default=42)
    parser.add_argument("--reset", action="store_true", help="remove everything this script created")
    parser.add_argument(
        "--cluster", action="store_true", help="run community detection after seeding"
    )
    args = parser.parse_args()

    database_url = os.getenv("SQLALCHEMY_DB_URL")
    if not database_url:
        raise RuntimeError("SQLALCHEMY_DB_URL is not configured")
    engine = create_engine(database_url)
    users = build_users()

    if args.reset:
        reset(engine, users)
        return

    rng = random.Random(args.random_seed)
    posts = build_posts(rng, users, min(args.per_category, 400), args.days)
    likes, comments = build_engagement(
        rng, users, posts, args.likes_per_user, args.comments_per_user
    )
    friendships = build_friendships(rng, users, args.friends_per_user)

    # The detailed posts use their own random stream, so adding them did not change the
    # short posts, likes and comments that earlier runs already created.
    long_rng = random.Random(args.random_seed + 1)
    long_posts = build_long_posts(long_rng, users, args.days)
    long_likes, long_comments = build_engagement(
        long_rng, users, long_posts, max(1, args.likes_per_user // 4), max(1, args.comments_per_user // 4)
    )
    posts += long_posts
    likes += long_likes
    comments += long_comments

    seed(engine, users, posts, likes, comments, friendships)

    print(
        f"Seeded {len(users)} accounts, {len(posts)} posts ({len(long_posts)} detailed) across "
        f"{len(TOPICS)} categories, "
        f"{len(likes)} likes, {len(comments)} comments and {len(friendships)} friendships"
    )
    with engine.connect() as conn:
        rows = conn.execute(
            text("""
                SELECT c.name, COUNT(*) FROM "Category" c
                JOIN "_CategoryToPost" cp ON cp."A" = c.id
                JOIN "Post" p ON p.id = cp."B" AND p.status = 'PUBLISHED'
                GROUP BY c.name ORDER BY c.name
            """)
        ).fetchall()
    for name, count in rows:
        print(f"  {name}: {count} published posts")

    if args.cluster:
        from cluster_users import run_community_detection

        run_community_detection()


if __name__ == "__main__":
    main()
