import json
import os
import time
import urllib.request
import uuid

from env_config import load_worker_environment

load_worker_environment()

from sentry_config import init_sentry

init_sentry()

import sentry_sdk
import numpy as np
from PIL import Image
from redis import Redis
from sqlalchemy import create_engine, text
from cluster_users import run_community_detection

STREAM_NAME = "ml-stream"
GROUP_NAME = "ml-workers"
CONSUMER_NAME = f"worker-{uuid.uuid4()}"

# Retries: a message stays pending until it is acknowledged, so one whose processing failed, or
# whose consumer died mid-job, is reclaimed once it has been idle this long and processed again.
# After MAX_DELIVERIES attempts it is moved to the dead-letter stream for inspection.
RETRY_IDLE_MS = int(os.getenv("ML_RETRY_IDLE_MS", "60000"))
RECLAIM_INTERVAL_SECONDS = float(os.getenv("ML_RECLAIM_INTERVAL_SECONDS", "30"))
MAX_DELIVERIES = int(os.getenv("ML_MAX_DELIVERIES", "5"))
DEAD_LETTER_STREAM = f"{STREAM_NAME}:dead"
DEAD_LETTER_MAXLEN = 1000

# Define possible feed categories
CATEGORIES = ["Technology", "Sports", "Music", "Movies", "Gaming", "News", "Programming",
              "Food", "Fashion and beauty", "Business and finance", "Arts and culture",
              "Animal", "Funny", "Science", "Nature", "Politics", "Anime and manga"]

# 1. Initialize Models (Lazy-loaded on first use to save memory)
print("Loading ML Models...")
print("Loading Trust & Safety Models...")

# These are smaller and loaded immediately
toxicity_classifier = None
vision_classifier = None
embedding_model = None
content_classifier = None

def get_toxicity_classifier():
    global toxicity_classifier
    if toxicity_classifier is None:
        print("[Model] Loading toxicity classifier...")
        from transformers import pipeline
        toxicity_classifier = pipeline("text-classification", model="unitary/toxic-bert")
    return toxicity_classifier

def get_vision_classifier():
    global vision_classifier
    if vision_classifier is None:
        print("[Model] Loading vision classifier...")
        from transformers import pipeline
        vision_classifier = pipeline("image-classification", model="Falconsai/nsfw_image_detection")
    return vision_classifier

def get_embedding_model():
    global embedding_model
    if embedding_model is None:
        print("[Model] Loading embedding model...")
        from sentence_transformers import SentenceTransformer
        embedding_model = SentenceTransformer('all-MiniLM-L6-v2')
    return embedding_model

def get_content_classifier():
    global content_classifier
    if content_classifier is None:
        print("[Model] Loading content classifier (lightweight)...")
        from transformers import pipeline
        # Use a smaller, faster zero-shot model instead of bart-large-mnli
        # facebook/bart-large-mnli is 1.6GB, but we can use a smaller distilled version
        try:
            content_classifier = pipeline(
                "zero-shot-classification",
                model="cross-encoder/nli-distilroberta-base",
                device=-1  # CPU only, no GPU
            )
        except Exception as e:
            print(f"[Warning] Could not load distilroberta, falling back to simpler approach: {e}")
            # Fallback: just use labels directly without ML classification
            content_classifier = None
    return content_classifier

# Multilingual fallback for posts the English classifier cannot read (e.g. Vietnamese) or
# is unsure about. It is about seven times slower on CPU, so it reads only a post's
# opening and keeps a label only above MULTILINGUAL_MIN_CONFIDENCE: its weakest guesses
# are often wrong, and an uncategorized post still reaches feeds through vector matching.
# Set ML_MULTILINGUAL_CATEGORIES=false to turn it off (it needs about 1 GB more memory).
MULTILINGUAL_MODEL = "MoritzLaurer/mDeBERTa-v3-base-xnli-multilingual-nli-2mil7"
MULTILINGUAL_MAX_CHARS = 300
MULTILINGUAL_MIN_CONFIDENCE = 0.25
MULTILINGUAL_ENABLED = os.getenv("ML_MULTILINGUAL_CATEGORIES", "true").lower() != "false"
multilingual_pipeline = None


def get_multilingual_classifier():
    """A zero-shot classifier for any language, or None when it is disabled or fails to load."""
    global multilingual_pipeline
    if not MULTILINGUAL_ENABLED:
        return None
    if multilingual_pipeline is None:
        print("[Model] Loading multilingual content classifier...")
        try:
            import torch
            from transformers import pipeline

            torch.set_num_threads(os.cpu_count() or 1)
            multilingual_pipeline = pipeline(
                "zero-shot-classification", model=MULTILINGUAL_MODEL, device=-1
            )
        except Exception as e:
            print(f"[Warning] Could not load the multilingual classifier: {e}")
            return None

    def classify(content, labels):
        # One batch for all labels; the topic is almost always stated in the opening.
        return multilingual_pipeline(
            content[:MULTILINGUAL_MAX_CHARS], labels, batch_size=len(labels)
        )

    return classify


def looks_non_english(content: str) -> bool:
    """True when many letters fall outside basic Latin, as in Vietnamese or Thai text."""
    letters = [char for char in content if char.isalpha()]
    if not letters:
        return False
    non_ascii = sum(1 for char in letters if not char.isascii())
    return non_ascii / len(letters) > 0.05


def categorize_any_language(content: str) -> list:
    """
    The English classifier for English posts, with the multilingual one for other
    languages and for English posts the English classifier could not place.
    """
    non_english = looks_non_english(content)
    if not non_english:
        assigned = categorize_content(content)
        if assigned:
            return assigned

    multilingual = get_multilingual_classifier()
    if not multilingual:
        return [] if not non_english else categorize_content(content)
    return [
        (name, score)
        for name, score in categorize_content(content, multilingual)
        if score >= MULTILINGUAL_MIN_CONFIDENCE
    ]

# 2. Database & Redis Connections (initialized in main)
engine = None
redis_conn = None

def categorize_content(content: str, classifier=None) -> list:
    """
    Returns the (category, confidence) pairs the zero-shot classifier assigns to the
    text, best first, or an empty list when it is unavailable or unsure. A different
    zero-shot pipeline can be passed in (backfill_categories.py --multilingual does).
    """
    classifier = classifier or get_content_classifier()
    if not classifier:
        print("[Warning] Content classifier unavailable, skipping categorization")
        return []

    # The model guesses which categories fit best and ranks them
    classification = classifier(content, CATEGORIES)

    # Get ALL categories with confidence above threshold (not just top 1)
    # This allows posts to be tagged with multiple relevant categories
    CATEGORY_CONFIDENCE_THRESHOLD = 0.5
    assigned_categories = []

    for category, score in zip(classification['labels'], classification['scores']):
        if score >= CATEGORY_CONFIDENCE_THRESHOLD:
            assigned_categories.append((category, score))

    # Scores are a softmax across all categories, so short or mixed posts rarely
    # clear the threshold and were left uncategorized, which hid them from the
    # topic-based feed of users whose interest vector is not ready yet. Keep the
    # best label when it is still clearly above chance (2x a uniform guess).
    top_category, top_score = classification['labels'][0], classification['scores'][0]
    if not assigned_categories and top_score >= 2 / len(CATEGORIES):
        assigned_categories.append((top_category, top_score))

    # Sort by confidence descending for logging
    assigned_categories.sort(key=lambda x: x[1], reverse=True)
    return assigned_categories

def link_post_categories(conn, post_id: str, assigned_categories: list):
    """Links a post to its categories, creating any category that does not exist yet."""
    if not assigned_categories:
        return

    category_links = []
    category_log = []

    for category_name, confidence in assigned_categories:
        # Get or create category by name
        category_result = conn.execute(
            text('SELECT id FROM "Category" WHERE name = :name'),
            {"name": category_name},
        ).fetchone()

        if category_result:
            category_id = str(category_result[0])
        else:
            # Create new category if it doesn't exist
            category_id = str(uuid.uuid4())
            conn.execute(
                text('INSERT INTO "Category" (id, name) VALUES (:id, :name)'),
                {"id": category_id, "name": category_name},
            )
            print(f"[Category] Created new category: {category_name} ({category_id[:8]}...)")

        # Track link to insert
        category_links.append({"A": category_id, "B": post_id})
        category_log.append(f"{category_name} ({confidence:.2f})")

    # Bulk insert all category links for this post
    conn.execute(
        text("""
            INSERT INTO "_CategoryToPost" ("A", "B")
            VALUES (:A, :B)
            ON CONFLICT DO NOTHING
        """),
        category_links,
    )

    print(f"[Category] Post {post_id} tagged as: {', '.join(category_log)}")

def process_new_post(post_id: str, content: str, image_urls: list):
    """
    This function is executed by the Redis Streams worker for each new post event.
    It analyzes the post for safety. If safe, generates vectors and categorizes.
    """
    print(f"Processing Post: {post_id}")

    status = "PUBLISHED"
    reason = None

    # 1. Text Toxicity Check
    if content:
        tox_classifier = get_toxicity_classifier()
        tox_res = tox_classifier(content)[0]
        # 'toxic-bert' returns labels like 'toxic', 'severe_toxic', 'obscene', etc.
        if tox_res['score'] > 0.85 and tox_res['label'] != 'non-toxic':
            status = "REJECTED"
            reason = f"Flagged for {tox_res['label']} language."

    # 2. Image NSFW Check
    if status == "PUBLISHED" and image_urls:
        vision_clf = get_vision_classifier()
        for url in image_urls:
            try:
                # Download image temporarily into RAM
                urllib.request.urlretrieve(url, "temp.jpg")
                img = Image.open("temp.jpg")
                vision_res = vision_clf(img)
                
                # Check the top prediction
                if vision_res[0]['label'] == 'nsfw' and vision_res[0]['score'] > 0.80:
                    status = "REJECTED"
                    reason = "Flagged for explicit imagery."
                    break
            except Exception as e:
                print(f"Image moderation failed: {e}")


    # 3. Update PostgreSQL
    # We use raw SQL here to easily handle the pgvector syntax
    with engine.begin() as conn:
        if status == "REJECTED":
            conn.execute(
                text("""
                    UPDATE "Post"
                    SET status = 'REJECTED', "moderationReason" = :reason
                    WHERE id = :post_id
                """),
                {"reason": reason, "post_id": post_id}
            )
            print(f"Post {post_id} REJECTED: {reason}")
            return # Stop processing. Do not vectorize or push to feeds!
        
        # Generate the Embedding Vector
        # Converts the text into an array of 384 floating-point numbers
        emb_model = get_embedding_model()
        vector = emb_model.encode(content).tolist()
        
        # Zero-Shot Classification
        assigned_categories = categorize_any_language(content)

        # 1. Update the Post's vector
        conn.execute(
            text("""
                UPDATE "Post" 
                SET status = 'PUBLISHED', "contentVector" = CAST(:vector AS vector) 
                WHERE id = :post_id
            """),
            {"vector": json.dumps(vector), "post_id": post_id}
        )
        
        # 2. If categorized, link post to all matching categories
        link_post_categories(conn, post_id, assigned_categories)

    print(f"Successfully processed and vectorized post {post_id}")

# Short descriptions used to embed a topic that has too few posts for a reliable centroid.
# Bare names like "Food" embed far from real posts about food, so a profile built from them
# matched nothing; descriptions with typical vocabulary land much closer to the posts.
TOPIC_DESCRIPTIONS = {
    "Technology": "gadgets, smartphones, laptops, apps, AI features and new devices",
    "Sports": "football matches, training, athletes, tournaments, goals and teams",
    "Music": "songs, albums, concerts, playlists, musicians and instruments",
    "Movies": "films, cinema, directors, actors, trailers and watchlists",
    "Gaming": "video games, consoles, streaming, esports, boss fights and co-op",
    "News": "local news, updates, reports, officials, announcements and events",
    "Programming": "code, software development, debugging, tests and developer tools",
    "Food": "cooking, recipes, restaurants, street food, baking and dinner",
    "Fashion and beauty": "outfits, style, clothing, skincare, makeup and accessories",
    "Business and finance": "money, investing, budgets, startups, markets and small business",
    "Arts and culture": "art, museums, exhibitions, theater, books, painting and design",
    "Animal": "pets, dogs, cats, shelters, wildlife and animal care",
    "Funny": "jokes, memes, embarrassing moments and everyday humor",
    "Science": "research, experiments, physics, biology, space and scientific papers",
    "Nature": "hiking, forests, mountains, outdoors, landscapes and wildlife",
    "Politics": "elections, policy, government, voting, laws and public debate",
    "Anime and manga": "anime series, manga volumes, episodes, characters and cosplay",
}

# A topic needs at least this many embedded posts before its centroid is trusted.
MIN_POSTS_FOR_TOPIC_CENTROID = 5


def build_topic_profile(conn, selected_topics: list):
    """
    The centroid of recent published posts in each topic, or an embedded description when
    a topic has too few posts, averaged into one unit vector.
    """
    rows = conn.execute(
        text("""
            SELECT lower(c.name), AVG(p."contentVector")::text
            FROM "Category" c
            JOIN "_CategoryToPost" cp ON cp."A" = c.id
            JOIN "Post" p ON p.id = cp."B"
            WHERE lower(c.name) = ANY(:topics)
              AND p.status = 'PUBLISHED'
              AND p."contentVector" IS NOT NULL
              AND p."createdAt" > NOW() - INTERVAL '180 days'
            GROUP BY lower(c.name)
            HAVING COUNT(*) >= :min_posts
        """),
        {"topics": [topic.lower() for topic in selected_topics], "min_posts": MIN_POSTS_FOR_TOPIC_CENTROID},
    ).fetchall()
    centroids = {name: np.array(json.loads(vector)) for name, vector in rows}

    descriptions = {name.lower(): text_ for name, text_ in TOPIC_DESCRIPTIONS.items()}
    missing = [topic for topic in selected_topics if topic.lower() not in centroids]
    if missing:
        emb_model = get_embedding_model()
        texts = [f"{topic}: {descriptions.get(topic.lower(), topic)}" for topic in missing]
        for topic, vector in zip(missing, emb_model.encode(texts)):
            centroids[topic.lower()] = np.array(vector)

    prototypes = [vector / np.linalg.norm(vector) for vector in centroids.values()]
    profile = np.mean(prototypes, axis=0)
    return profile / np.linalg.norm(profile), len(rows), len(missing)


def initialize_user_vector(user_id: str, selected_topics: list):
    """
    Called when a user finishes onboarding and selects categories.
    """
    print(f"Initializing vector for user {user_id} with topics: {selected_topics}")
    if not selected_topics:
        print(f"[Vector] User {user_id} has no topics, leaving the interest vector unset")
        return

    with engine.begin() as conn:
        vector, from_posts, from_descriptions = build_topic_profile(conn, selected_topics)

        # Save it to the User's record
        conn.execute(
            text("""
                UPDATE "User" 
                SET "interestVector" = CAST(:vector AS vector)
                WHERE id = :user_id
            """),
            {"vector": json.dumps(vector.tolist()), "user_id": user_id}
        )
    print(
        f"User {user_id} interest vector initialized successfully "
        f"({from_posts} topics from posts, {from_descriptions} from descriptions)."
    )

def update_user_vector(user_id: str, post_id: str, interaction_weight: float):
    """
    Shifts the User's Interest Vector towards the Post's Vector based on interaction weight.
    
    Includes TEMPORAL DECAY: recent interactions influence the profile 5x more than
    month-old interactions. This prevents stale preferences from dominating modern taste.
    """
    print(f"Updating vector for User {user_id} based on Post {post_id} (Weight: {interaction_weight})")

    with engine.begin() as conn:
        # 1. Fetch both vectors and interaction timestamp
        result = conn.execute(
            text("""
                SELECT 
                    (SELECT "interestVector"::text FROM "User" WHERE id = :user_id),
                    (SELECT "contentVector"::text FROM "Post" WHERE id = :post_id),
                    (SELECT "createdAt" FROM "Post" WHERE id = :post_id),
                    NOW()
            """),
            {"user_id": user_id, "post_id": post_id}
        ).fetchone()

        user_vec_str, post_vec_str, post_created_at, now = result

        if not post_vec_str:
            print(f"[Vector] Post {post_id} hasn't been vectorized yet")
            return

        post_vec = np.array(json.loads(post_vec_str))
        
        # 2. Calculate temporal decay factor
        # Posts older than 30 days have minimal influence (e^(-1) ≈ 0.37)
        # Posts from today have full influence (e^0 = 1)
        days_old = (now - post_created_at).days
        temporal_decay = np.exp(-days_old / 30.0)  # Half-life of ~20 days
        
        # Apply decay to the interaction weight (5x boost to recent interactions)
        decayed_weight = interaction_weight * temporal_decay
        print(f"[Vector] Days old: {days_old}, Decay factor: {temporal_decay:.3f}, Decayed weight: {decayed_weight:.3f}")
        
        # If the user has no vector yet, initialize it directly to the post's vector
        if not user_vec_str:
            new_user_vec = post_vec
        else:
            user_vec = np.array(json.loads(user_vec_str))
            
            # --- THE ALGORITHM ---
            # Learning Rate controls how fast tastes change. 
            # 0.05 means a single interaction shifts their profile by max 5%.
            LEARNING_RATE = 0.05 
            
            # Calculate the movement with temporal decay applied
            movement = LEARNING_RATE * decayed_weight
            
            # Shift the vector: UserVec = UserVec + movement * (PostVec - UserVec)
            new_user_vec = user_vec + movement * (post_vec - user_vec)
            
            # Normalize the vector back to a length of 1 (required for cosine similarity)
            new_user_vec = new_user_vec / np.linalg.norm(new_user_vec)

        # 3. Save the new vector back to the database
        conn.execute(
            text("""
                UPDATE "User" 
                SET "interestVector" = CAST(:vector AS vector) 
                WHERE id = :user_id
            """),
            {"vector": json.dumps(new_user_vec.tolist()), "user_id": user_id}
        )
        
    print(f"User {user_id} vector successfully updated.")

def ensure_consumer_group():
    try:
        redis_conn.xgroup_create(STREAM_NAME, GROUP_NAME, id="0", mkstream=True)
        print(f"[Redis] Consumer group '{GROUP_NAME}' created")
    except Exception as e:
        if "BUSYGROUP" in str(e):
            print(f"[Redis] Consumer group already exists")
        else:
            print(f"[ERROR] Failed to create consumer group: {e}")
            raise

def handle_event(event_type, data):
    if event_type == "INIT_USER_VECTOR":
        initialize_user_vector(
            user_id=data["userId"],
            selected_topics=data["topics"]
        )
    elif event_type == "PROCESS_NEW_POST":
        process_new_post(
            post_id=data["postId"],
            content=data["content"],
            image_urls=data.get("imageUrls", [])
        )
    elif event_type == "UPDATE_USER_VECTOR":
        update_user_vector(
            user_id=data["userId"],
            post_id=data["postId"],
            interaction_weight=data["weight"]
        )
    elif event_type == "TRIGGER_COMMUNITY_CLUSTERING":
        run_community_detection()
        print("[Event] Community clustering triggered (placeholder)")
    else:
        print(f"[Warning] Unknown event type: {event_type}")

def process_stream_message(msg_id, fields):
    event_type = fields.get("type", "UNKNOWN")
    transaction_name = f"{STREAM_NAME} {event_type}"

    with sentry_sdk.new_scope() as scope:
        scope.set_tag("messaging.operation.name", "process")
        scope.set_tag("worker.event_type", event_type)

        trace_headers = {
            key: fields[key]
            for key in ("sentry-trace", "baggage")
            if fields.get(key)
        }
        if trace_headers:
            continued_transaction = scope.continue_trace(
                trace_headers,
                op="queue.process",
                name=transaction_name,
            )
            transaction_context = sentry_sdk.start_transaction(
                transaction=continued_transaction,
            )
        else:
            transaction_context = sentry_sdk.start_transaction(
                op="queue.process",
                name=transaction_name,
            )

        with transaction_context as transaction:
            try:
                data = json.loads(fields["data"])
                print(f"[Event] {event_type} received")
                handle_event(event_type, data)
                redis_conn.xack(STREAM_NAME, GROUP_NAME, msg_id)
                transaction.set_status("ok")
                return True
            except Exception as error:
                transaction.set_status("internal_error")
                sentry_sdk.capture_exception(error)
                print(f"[Error] Failed processing message {msg_id}: {error}")
                return False

def reclaim_stale_messages():
    """
    Takes over messages left unacknowledged for RETRY_IDLE_MS (failed attempts, or a consumer
    that died) and retries them. Messages that keep failing go to the dead-letter stream.
    Returns how many messages were reclaimed.
    """
    _next_id, claimed, *_deleted = redis_conn.xautoclaim(
        STREAM_NAME,
        GROUP_NAME,
        CONSUMER_NAME,
        min_idle_time=RETRY_IDLE_MS,
        start_id="0-0",
        count=10,
    )
    if not claimed:
        return 0

    pending = redis_conn.xpending_range(
        STREAM_NAME,
        GROUP_NAME,
        min=claimed[0][0],
        max=claimed[-1][0],
        count=100,
        consumername=CONSUMER_NAME,
    )
    deliveries = {entry["message_id"]: entry["times_delivered"] for entry in pending}

    for msg_id, fields in claimed:
        attempts = deliveries.get(msg_id, 1)
        if attempts > MAX_DELIVERIES:
            redis_conn.xadd(
                DEAD_LETTER_STREAM,
                {**fields, "original_id": msg_id, "deliveries": attempts},
                maxlen=DEAD_LETTER_MAXLEN,
                approximate=True,
            )
            redis_conn.xack(STREAM_NAME, GROUP_NAME, msg_id)
            print(f"[Worker] Message {msg_id} failed {attempts - 1} times; moved to {DEAD_LETTER_STREAM}")
            continue

        print(f"[Worker] Retrying message {msg_id} (delivery {attempts})")
        process_stream_message(msg_id, fields)

    return len(claimed)

def start_stream_worker():
    print(f"[Worker] Starting Redis Stream consumer: {CONSUMER_NAME}")
    last_reclaim = 0.0

    while True:
        try:
            if time.monotonic() - last_reclaim >= RECLAIM_INTERVAL_SECONDS:
                last_reclaim = time.monotonic()
                reclaim_stale_messages()

            messages = redis_conn.xreadgroup(
                groupname=GROUP_NAME,
                consumername=CONSUMER_NAME,
                streams={STREAM_NAME: ">"},
                count=10,
                block=5000  # 5 seconds
            )

            for stream, msgs in messages:
                for msg_id, fields in msgs:
                    # With decode_responses=True, keys and values are already strings.
                    process_stream_message(msg_id, fields)

        except Exception as e:
            sentry_sdk.capture_exception(e)
            print(f"[Redis Error] {e}")
            time.sleep(1)

# 3. Start the Worker loop
if __name__ == '__main__':
    print("Starting ML Worker (Redis Streams)...")
    
    try:
        print("[Init] Loading environment variables...")

        db_url = os.getenv("SQLALCHEMY_DB_URL")
        if not db_url:
            raise RuntimeError("SQLALCHEMY_DB_URL is not configured")

        print("[Init] Connecting to PostgreSQL database...")
        engine = create_engine(db_url)
        print("[Init] Database engine created successfully")
        
        print("[Init] Connecting to Redis...")
        redis_url = os.getenv("REDIS_URL")
        if redis_url:
            redis_conn = Redis.from_url(redis_url, decode_responses=True)
        else:
            redis_conn = Redis(
                host=os.getenv("REDIS_HOST", "localhost"),
                port=int(os.getenv("REDIS_PORT", "6379")),
                decode_responses=True,
            )
        redis_conn.ping()
        print("[Init] Redis connection successful")
        
        ensure_consumer_group()
        start_stream_worker()
    except KeyboardInterrupt:
        print("\n[Worker] Shutting down gracefully...")
        sentry_sdk.flush(timeout=2)
    except Exception as e:
        sentry_sdk.capture_exception(e)
        sentry_sdk.flush(timeout=2)
        print(f"[FATAL ERROR] {e}")
        import traceback
        traceback.print_exc()
        exit(1)
