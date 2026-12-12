"""
Crawls image posts for every feed category from Openverse, Bluesky, Mastodon, Reddit and
DEV (see seed_sources.py), and seeds them for the demo.

Two steps, so the slow crawl runs once and the dataset can be checked before anything is
written to a database:

    python seed_image_posts.py crawl                          # every platform
    python seed_image_posts.py crawl --platforms bluesky,devto --per-category 30
    python seed_image_posts.py seed                           # inserts the dataset
    python seed_image_posts.py seed --platforms bluesky       # only one platform's posts
    python seed_image_posts.py seed --reset                   # removes what seed inserted

Crawling adds to seed-data/image-posts.json and tops every platform up to --per-category
posts in each category it covers, so running it again only fetches what is missing. It
keeps posts whose image is still online and served as an image, drops blocked words and
duplicates (by id, image URL and text), and records the author's name, handle, profile and
avatar URL. Openverse photos must be Creative Commons licensed. Reddit needs app
credentials: see reddit_ready in seed_sources.py.

Seeding runs the worker's own moderation models on every new post first and leaves out
what they flag. Posts are written by the persona accounts of seed_topic_posts.py, never
under the original authors' names, so run that script first; each post credits its author
and links to the original. The image is linked as a post attachment, not uploaded to
Cloudinary. Remove these posts with `seed --reset`: the app's delete would ask Cloudinary
for a file it never had (nobody can sign in as a persona to try, though). IDs are derived
from the platforms' ids: seeding again adds nothing new.
"""

import argparse
import io
import json
import os
import random
import re
import urllib.error
import urllib.parse
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from datetime import timedelta
from pathlib import Path

from seed_sources import PLATFORMS, USER_AGENT, fetch_category, make_author
from seed_topic_content import GENERIC_COMMENTS, TOPICS
from seed_topic_posts import seed_id, utc_now

DATASET_PATH = Path(__file__).resolve().parent / "seed-data" / "image-posts.json"
MAX_IMAGE_BYTES = 20 * 1024 * 1024
MIN_IMAGE_BYTES = 8 * 1024
# So one prolific author does not fill a category.
MAX_POSTS_PER_AUTHOR = 3
# The thresholds worker.py's process_new_post rejects posts at.
TOXICITY_THRESHOLD = 0.85
NSFW_THRESHOLD = 0.80

CATEGORY_EMOJI = {
    "Technology": "💻", "Sports": "🏅", "Music": "🎶", "Movies": "🎬", "Gaming": "🎮",
    "News": "📰", "Programming": "👨‍💻", "Food": "🍜", "Fashion and beauty": "💄",
    "Business and finance": "📈", "Arts and culture": "🎨", "Animal": "🐾", "Funny": "😂",
    "Science": "🔬", "Nature": "🌿", "Politics": "🏛️", "Anime and manga": "🌸",
}
# The credit line starts with a photo for photos, a memo for articles, a speech bubble for posts.
CREDIT_ICON = {"openverse": "📷", "devto": "📝"}

# Platform filters miss some adult or graphic posts, so check the words too.
BLOCKED_WORDS = re.compile(
    r"\b(hentai|ecchi|nsfw|porn|pr0n|xxx|adult|nude|naked|nudity|topless|erotic|sexy|fetish|"
    r"lingerie|bikinis?|boobs?|sex|sexual|ass|butt|bubblebutt|2girls1cup|2 girls 1 cup|white trash|"
    r"gore|gory|corpse|dead body|when they die|nazi|swastika|drunk|cocaine|weed|sleeping)\b",
    re.IGNORECASE,
)


# ----------------------------------------------------------------------------- dataset


def load_dataset(path: Path):
    if not path.exists():
        return []
    dataset = json.loads(path.read_text())
    for item in dataset:
        # Written before other platforms were added: Openverse only, keyed by openverseId.
        if "openverseId" in item:
            item["externalId"] = item.pop("openverseId")
            item["platform"] = "openverse"
            item["source"] = item["source"].title()
            item["author"] = make_author(item["creator"])
    return dataset


def save_dataset(path: Path, dataset):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(dataset, ensure_ascii=False, indent=1))


def mostly_tags_or_links(text: str) -> bool:
    """Hashtag walls and link drops: the feed shows hashtags as chips, leaving little else."""
    prose = re.sub(r"https?://\S+|[#@][\w.@-]+", " ", text)
    return len(re.findall(r"#\w+", text)) > 10 or len(re.findall(r"[^\W\d_]", prose)) < 25


def text_key(text: str) -> str:
    return re.sub(r"[\W\d_]+", "", text.lower())[:300]


# ----------------------------------------------------------------------------- crawl


def check_image(url: str):
    """Returns (mime type, size, final URL) when the URL serves a reasonably sized image, else None."""
    # Image hosts such as Flickr leave Content-Length out of HEAD answers, so ask for the
    # first byte instead: Content-Range then carries the full size.
    request = urllib.request.Request(url, headers={"User-Agent": USER_AGENT, "Range": "bytes=0-0"})
    try:
        with urllib.request.urlopen(request, timeout=20) as response:
            final_url = response.geturl()
            mime = (response.headers.get("Content-Type") or "").split(";")[0].strip().lower()
            content_range = response.headers.get("Content-Range") or ""
            if "/" in content_range:
                size = int(content_range.rsplit("/", 1)[1])
            elif response.headers.get("Content-Length"):
                size = int(response.headers["Content-Length"])
            else:
                size = len(response.read(MAX_IMAGE_BYTES + 1))
    except (urllib.error.URLError, TimeoutError, ValueError, OSError):
        return None
    # Flickr redirects removed photos to a "photo unavailable" placeholder.
    if "unavailable" in final_url or not mime.startswith("image/") or mime == "image/gif":
        return None
    if not MIN_IMAGE_BYTES <= size <= MAX_IMAGE_BYTES:
        return None
    return mime, size, final_url


def crawl_category(platform, category, want, pages, seen):
    """Up to `want` new posts for one platform and category, spread across its searches."""
    candidates, per_author = [], {}
    for candidate in fetch_category(platform, category, pages):
        words = " ".join([candidate["title"], candidate.pop("_words", "")] + candidate["tags"])
        if BLOCKED_WORDS.search(words) or mostly_tags_or_links(candidate["title"]):
            continue
        key = text_key(candidate["title"])
        if candidate["externalId"] in seen["ids"] or candidate["imageUrl"] in seen["urls"] or key in seen["texts"]:
            continue
        author = candidate["author"]["handle"] or candidate["creator"]
        if per_author.get(author, 0) >= MAX_POSTS_PER_AUTHOR:
            continue
        per_author[author] = per_author.get(author, 0) + 1
        seen["ids"].add(candidate["externalId"])
        seen["urls"].add(candidate["imageUrl"])
        seen["texts"].add(key)
        candidates.append(candidate)
        # Enough to survive the image checks: stop searching.
        if len(candidates) >= want * 1.4:
            break

    with ThreadPoolExecutor(max_workers=16) as pool:
        checks = list(pool.map(lambda c: check_image(c["imageUrl"]), candidates))
    kept = []
    for candidate, check in zip(candidates, checks):
        if check:
            candidate["mimeType"], candidate["size"], candidate["imageUrl"] = check
            kept.append(candidate)

    # Round-robin over the searches, so every subject is represented when trimming.
    by_query = {}
    for candidate in kept:
        by_query.setdefault(candidate["query"], []).append(candidate)
    chosen = []
    while len(chosen) < want and any(by_query.values()):
        for posts in by_query.values():
            if posts and len(chosen) < want:
                chosen.append(posts.pop(0))
    return chosen, len(candidates), len(kept)


def crawl(path: Path, platforms, per_category: int, pages: int):
    dataset = load_dataset(path)
    seen = {
        "ids": {item["externalId"] for item in dataset},
        "urls": {item["imageUrl"] for item in dataset},
        "texts": {text_key(item["title"]) for item in dataset},
    }

    for platform in platforms:
        ready = PLATFORMS[platform].get("ready")
        reason = ready() if ready else None
        if reason:
            print(f"{platform}: skipped, {reason}")
            continue
        for category in PLATFORMS[platform]["queries"]:
            have = sum(1 for item in dataset if item["platform"] == platform and item["category"] == category)
            want = per_category - have
            if want <= 0:
                continue
            chosen, found, online = crawl_category(platform, category, want, pages, seen)
            dataset += chosen
            # Saved as it goes, so an interrupted crawl keeps what it already fetched.
            save_dataset(path, dataset)
            print(f"{platform} {category}: +{len(chosen)} posts ({found} candidates, {online} images online)")

    print(f"Dataset has {len(dataset)} posts: " + ", ".join(
        f"{p} {sum(1 for item in dataset if item['platform'] == p)}" for p in PLATFORMS
    ))


# ----------------------------------------------------------------------------- seed


def write_content(item) -> str:
    emoji = CATEGORY_EMOJI.get(item["category"], "📷")
    first_line, _, rest = item["title"].partition("\n")
    sections = [f"{first_line} {emoji}" + (f"\n{rest}" if rest else "")]
    if item["tags"]:
        sections.append(" ".join(item["tags"]))
    handle = (item.get("author") or {}).get("handle")
    who = item["creator"] if not handle or handle in item["creator"] else f"{item['creator']} ({handle})"
    icon = CREDIT_ICON.get(item["platform"], "💬")
    credit = [f"{icon} {who} via {item['source']}", item["license"], item["landingUrl"]]
    sections.append(" · ".join(part for part in credit if part))
    return "\n\n".join(sections)


def public_id(item) -> str:
    # Not a Cloudinary id, so the image is never uploaded or deleted there.
    if item["platform"] == "openverse":
        return f"openverse/{item['externalId']}"
    return item["externalId"].replace(":", "/", 1)


def personas_by_category():
    return {
        category: [seed_id("user", p["username"]) for p in topic["personas"]]
        for category, topic in TOPICS.items()
    }


def build_rows(dataset, days: int, random_seed: int):
    rng = random.Random(random_seed)
    personas = personas_by_category()
    now = utc_now()
    posts, attachments, likes, comments = [], [], [], []

    for item in dataset:
        post_id = seed_id("image-post", item["externalId"])
        author = rng.choice(personas[item["category"]])
        created_at = now - timedelta(seconds=rng.uniform(0, days * 24 * 60 * 60))
        filename = Path(urllib.parse.urlparse(item["imageUrl"]).path).name or "image.jpg"
        posts.append({
            "id": post_id, "authorId": author, "content": write_content(item),
            "category": item["category"], "createdAt": created_at,
        })
        attachments.append({
            "id": seed_id("image-attachment", item["externalId"]),
            "url": item["imageUrl"],
            "publicId": public_id(item),
            "filename": filename[:200],
            "mimeType": item["mimeType"],
            "size": item["size"],
            "postId": post_id,
            "createdAt": created_at,
        })

        # A little engagement from the category's other personas.
        others = [p for p in personas[item["category"]] if p != author]
        for liker in rng.sample(others, min(len(others), rng.randint(0, 4))):
            likes.append({
                "id": seed_id("image-like", liker, post_id), "userId": liker, "postId": post_id,
                "createdAt": created_at + (now - created_at) * rng.uniform(0.05, 0.9),
            })
        if others and rng.random() < 0.3:
            commenter = rng.choice(others)
            pool = TOPICS[item["category"]]["comments"] + GENERIC_COMMENTS
            comments.append({
                "id": seed_id("image-comment", commenter, post_id), "authorId": commenter,
                "postId": post_id, "content": rng.choice(pool),
                "createdAt": created_at + (now - created_at) * rng.uniform(0.05, 0.9),
            })

    return posts, attachments, likes, comments


def load_image(url: str):
    from PIL import Image

    request = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
    try:
        with urllib.request.urlopen(request, timeout=30) as response:
            image = Image.open(io.BytesIO(response.read(MAX_IMAGE_BYTES + 1))).convert("RGB")
    except Exception:  # noqa: BLE001 - an unreadable image is let through, as the worker does
        return None
    # The classifier looks at 224px; a small copy keeps a batch of images light.
    image.thumbnail((512, 512))
    return image


def moderate(posts, attachments):
    """The worker's checks for new posts: toxic text and explicit images. Returns flagged post ids."""
    from transformers import pipeline

    print(f"Moderating {len(posts)} posts...")
    toxicity = pipeline("text-classification", model="unitary/toxic-bert")
    results = toxicity([post["content"] for post in posts], batch_size=32, truncation=True)
    flagged = {
        post["id"] for post, result in zip(posts, results)
        if result["label"] != "non-toxic" and result["score"] > TOXICITY_THRESHOLD
    }
    print(f"  {len(flagged)} flagged for their text")

    vision = pipeline("image-classification", model="Falconsai/nsfw_image_detection")
    pending = [a for a in attachments if a["postId"] not in flagged]
    explicit = 0
    with ThreadPoolExecutor(max_workers=8) as pool:
        for start in range(0, len(pending), 64):
            batch = pending[start:start + 64]
            for attachment, image in zip(batch, pool.map(lambda a: load_image(a["url"]), batch)):
                if image is None:
                    continue
                top = vision(image)[0]
                if top["label"] == "nsfw" and top["score"] > NSFW_THRESHOLD:
                    flagged.add(attachment["postId"])
                    explicit += 1
    print(f"  {explicit} flagged for their image")
    return flagged


def seed(engine, dataset, days: int, random_seed: int):
    from sentence_transformers import SentenceTransformer
    from sqlalchemy import text

    posts, attachments, likes, comments = build_rows(dataset, days, random_seed)

    with engine.connect() as conn:
        persona_ids = list({pid for ids in personas_by_category().values() for pid in ids})
        present = conn.execute(
            text('SELECT COUNT(*) FROM "User" WHERE id = ANY(:ids)'), {"ids": persona_ids}
        ).scalar()
        if present != len(persona_ids):
            raise RuntimeError(
                f"Only {present} of {len(persona_ids)} persona accounts exist: run seed_topic_posts.py first"
            )
        # Skip images another post already uses, such as ones from an earlier dataset.
        used = {
            row[0] for row in conn.execute(
                text('SELECT url FROM "Attachment" WHERE url = ANY(:urls)'),
                {"urls": [a["url"] for a in attachments]},
            )
        }
        existing = {
            row[0] for row in conn.execute(
                text('SELECT id FROM "Post" WHERE id = ANY(:ids)'), {"ids": [p["id"] for p in posts]}
            )
        }
    fresh = {
        a["postId"] for a in attachments if a["url"] not in used and a["postId"] not in existing
    }
    skipped_images = sum(1 for a in attachments if a["url"] in used and a["postId"] not in existing)
    posts = [p for p in posts if p["id"] in fresh]
    attachments = [a for a in attachments if a["postId"] in fresh]
    if not posts:
        print("Nothing new to seed: every post in the dataset is already in the database")
        return

    fresh -= moderate(posts, attachments)
    posts = [p for p in posts if p["id"] in fresh]
    attachments = [a for a in attachments if a["postId"] in fresh]
    likes = [like for like in likes if like["postId"] in fresh]
    comments = [c for c in comments if c["postId"] in fresh]
    if not posts:
        print("Nothing to seed: moderation flagged every new post")
        return

    print(f"Embedding {len(posts)} posts...")
    model = SentenceTransformer("all-MiniLM-L6-v2")
    vectors = model.encode([p["content"] for p in posts], batch_size=64)

    with engine.begin() as conn:
        category_ids = {
            name: cid for cid, name in conn.execute(text('SELECT id, name FROM "Category"'))
        }
        missing = {p["category"] for p in posts} - category_ids.keys()
        if missing:
            raise RuntimeError(f"Categories missing from the database: {sorted(missing)}")

        conn.execute(
            text("""
                INSERT INTO "Post"
                  (id, "authorId", content, "contentVector", status, "createdAt", "updatedAt")
                VALUES
                  (:id, :authorId, :content, CAST(:vector AS vector), 'PUBLISHED',
                   :createdAt, :createdAt)
                ON CONFLICT (id) DO NOTHING
            """),
            [
                {**{k: p[k] for k in ("id", "authorId", "content", "createdAt")},
                 "vector": json.dumps(v.tolist())}
                for p, v in zip(posts, vectors)
            ],
        )
        conn.execute(
            text("""
                INSERT INTO "Attachment"
                  (id, url, "publicId", type, filename, "mimeType", size, status, "postId", "createdAt")
                VALUES
                  (:id, :url, :publicId, 'IMAGE', :filename, :mimeType, :size, 'USED', :postId, :createdAt)
                ON CONFLICT (id) DO NOTHING
            """),
            attachments,
        )
        conn.execute(
            text('INSERT INTO "_CategoryToPost" ("A", "B") VALUES (:A, :B) ON CONFLICT DO NOTHING'),
            [{"A": category_ids[p["category"]], "B": p["id"]} for p in posts],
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

    print(
        f"Seeded {len(posts)} image posts, {len(likes)} likes and {len(comments)} comments"
        + (f" ({skipped_images} images already in use were skipped)" if skipped_images else "")
    )


def reset(engine, dataset):
    from sqlalchemy import text

    ids = [seed_id("image-post", item["externalId"]) for item in dataset]
    with engine.begin() as conn:
        # Attachments, likes and comments cascade with their post.
        deleted = conn.execute(text('DELETE FROM "Post" WHERE id = ANY(:ids)'), {"ids": ids}).rowcount
    print(f"Removed {deleted} seeded image posts")


def platform_list(value: str):
    platforms = [p.strip() for p in value.split(",") if p.strip()]
    unknown = set(platforms) - PLATFORMS.keys()
    if unknown:
        raise argparse.ArgumentTypeError(f"unknown platforms {sorted(unknown)}; choose from {sorted(PLATFORMS)}")
    return platforms


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawTextHelpFormatter)
    sub = parser.add_subparsers(dest="command", required=True)
    crawl_parser = sub.add_parser("crawl", help="crawl the platforms and add to the dataset")
    crawl_parser.add_argument("--per-category", type=int, default=100,
                              help="posts per category from each platform")
    crawl_parser.add_argument("--pages", type=int, default=3, help="result pages per search")
    seed_parser = sub.add_parser("seed", help="insert the dataset into the database")
    seed_parser.add_argument("--days", type=int, default=14, help="spread posts over this many days")
    seed_parser.add_argument("--random-seed", type=int, default=7)
    seed_parser.add_argument("--reset", action="store_true", help="remove the seeded image posts")
    for p in (crawl_parser, seed_parser):
        p.add_argument("--dataset", type=Path, default=DATASET_PATH)
        p.add_argument("--platforms", type=platform_list, default=list(PLATFORMS),
                       help=f"comma-separated, from {', '.join(PLATFORMS)} (default: all)")
    args = parser.parse_args()

    if args.command == "crawl":
        crawl(args.dataset, args.platforms, args.per_category, args.pages)
        return

    from sqlalchemy import create_engine

    database_url = os.getenv("SQLALCHEMY_DB_URL")
    if not database_url:
        raise RuntimeError("SQLALCHEMY_DB_URL is not configured")
    engine = create_engine(database_url)
    dataset = [item for item in load_dataset(args.dataset) if item["platform"] in args.platforms]
    if args.reset:
        reset(engine, dataset)
    else:
        seed(engine, dataset, args.days, args.random_seed)


if __name__ == "__main__":
    main()
