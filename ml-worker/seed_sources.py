"""
The platforms seed_image_posts.py crawls. Each one turns its API's results into candidate
posts in the same shape, so the rest of the pipeline (validation, deduplication, image
checks, seeding) does not care where a post came from:

    externalId   stable id; a bare Openverse id, otherwise "<platform>:<id on the platform>"
    platform     openverse, bluesky, reddit, mastodon or devto
    category     the feed category the search belongs to
    query        the search, hashtag, subreddit or tag that found it
    title        the post's text (a photo's title on Openverse)
    tags         up to 4 hashtags that are not already in the text
    creator      who to credit, as the platform names them
    author       {name, handle, profileUrl, avatarUrl}; avatarUrl is None when not provided
    license      the content license, "" when the platform has none
    source       where the post lives, ready to show ("Flickr", "Bluesky", ...)
    landingUrl   the original post
    imageUrl     its first image

Every fetcher skips posts whose authors opted out of being shown or indexed elsewhere, and
posts their platform marks as adult or sensitive. Hashnode is not here: since May 2026 its
API only answers paid Pro publications, and only about their own posts.
"""

import base64
import html
import json
import os
import re
import sys
import time
import urllib.error
import urllib.parse
import urllib.request

USER_AGENT = "PingpongDemoSeeder/1.0 (educational demo)"

# ----------------------------------------------------------------------------- shared


# Seconds between requests, inside each platform's published or observed rate limit.
REQUEST_INTERVAL = {
    "openverse": 0.8,  # anonymous: 100 a minute, 1,000 a day
    "bluesky": 0.4,
    "reddit": 1.0,  # OAuth: 100 a minute
    "mastodon": 1.1,  # 300 per 5 minutes
    "devto": 1.0,
}
_last_request = {}


def fetch_json(platform: str, url: str, headers=None, data=None):
    wait = REQUEST_INTERVAL[platform] - (time.monotonic() - _last_request.get(platform, 0))
    if wait > 0:
        time.sleep(wait)
    request = urllib.request.Request(
        url, data=data, headers={"User-Agent": USER_AGENT, "Accept": "application/json", **(headers or {})}
    )
    for attempt in range(4):
        _last_request[platform] = time.monotonic()
        try:
            with urllib.request.urlopen(request, timeout=30) as response:
                return json.load(response)
        except urllib.error.HTTPError as error:
            if error.code == 429:
                retry = int(error.headers.get("Retry-After") or 60)
                print(f"  {platform}: rate limited, waiting {retry}s", file=sys.stderr)
                time.sleep(retry)
                continue
            if error.code >= 500 and attempt < 3:
                time.sleep(5)
                continue
            raise
        except (urllib.error.URLError, TimeoutError):
            if attempt < 3:
                time.sleep(5)
                continue
            raise
    raise RuntimeError(f"giving up on {url}")


# Camera, software and upload bookkeeping tags make poor hashtags.
JUNK_TAGS = {
    "flickr", "iphone", "android", "canon", "nikon", "sony", "fujifilm", "olympus", "panasonic",
    "eos", "dslr", "lens", "camera", "photo", "photography", "instagram", "instagramapp",
    "square", "squareformat", "uploaded", "upload", "jpg", "jpeg", "geotagged", "explore",
    "iphoneography", "unknown", "nofilter", "hdr", "lightroom", "photoshop",
}
# Titles that are only a camera file name, a date or a number say nothing about the photo.
JUNK_TITLE = re.compile(
    r"^(img|dsc|dscn|dscf|_mg|p\d|pict|photo|image|untitled|file|sam|gopr|mvi|wp)[\s_\-]*\d*$|^[\d\s_\-.:/]+$",
    re.IGNORECASE,
)


def make_tags(words, text: str = ""):
    """Up to 4 clean hashtags from `words`, leaving out any the text already contains."""
    present = {tag.lower() for tag in re.findall(r"#([A-Za-z0-9_-]+)", text)}
    seen, tags = set(), []
    for word in words:
        tag = re.sub(r"[^\w]", "", (word or "").lower())
        if (
            3 <= len(tag) <= 24 and not tag.isdigit() and tag not in JUNK_TAGS
            and tag not in seen and tag not in present
        ):
            seen.add(tag)
            tags.append(f"#{tag}")
        if len(tags) == 4:
            break
    return tags


def clean_title(raw: str):
    """A photo title on one line, or None when it is only a file name or number."""
    title = re.sub(r"\.(jpe?g|png|webp|gif|tiff?)$", "", (raw or "").strip(), flags=re.IGNORECASE)
    title = re.sub(r"[_\s]+", " ", title).strip(" -–|")
    if not title or JUNK_TITLE.match(title):
        return None
    if len(re.findall(r"[^\W\d_]", title)) < 4:
        return None
    if len(title) > 140:
        title = title[:137].rsplit(" ", 1)[0] + "…"
    return title


def clean_text(raw: str, max_chars: int = 500):
    """Post text with tidy whitespace and at most one blank line in a row, or None if too short."""
    lines = [re.sub(r"[ \t ]+", " ", line).strip() for line in (raw or "").replace("\r", "").split("\n")]
    text = re.sub(r"\n{3,}", "\n\n", "\n".join(lines)).strip()
    if len(re.findall(r"[^\W\d_]", text)) < 12:
        return None
    if len(text) > max_chars:
        text = text[: max_chars - 1].rsplit(" ", 1)[0].rstrip() + "…"
    return text


def html_to_text(content: str) -> str:
    content = re.sub(r"<br\s*/?>", "\n", content or "", flags=re.IGNORECASE)
    content = re.sub(r"</p>\s*<p[^>]*>", "\n\n", content, flags=re.IGNORECASE)
    return html.unescape(re.sub(r"<[^>]+>", "", content))


def make_author(name, handle=None, profile_url=None, avatar_url=None):
    # The feed turns every #word into a hashtag chip, so names keep the word without the #.
    name = re.sub(r"\s+", " ", (name or "").replace("#", "")).strip()
    return {
        "name": name or handle or "unknown",
        "handle": handle,
        "profileUrl": profile_url,
        "avatarUrl": avatar_url or None,
    }


def make_candidate(platform, native_id, category, query, text, tags, author, landing_url,
                   image_url, source, creator=None, license_name=""):
    return {
        "externalId": native_id if platform == "openverse" else f"{platform}:{native_id}",
        "platform": platform,
        "category": category,
        "query": query,
        "title": text,
        "tags": tags,
        "creator": creator or author["name"],
        "author": author,
        "license": license_name,
        "source": source,
        "landingUrl": landing_url,
        "imageUrl": image_url,
    }


# ----------------------------------------------------------------------------- openverse

# Each category is crawled through several concrete searches, so its posts cover more than
# one subject. Searches are plain photo subjects that clearly belong to the category.
OPENVERSE_QUERIES = {
    "Technology": ["smartphone", "laptop", "robot", "circuit board", "virtual reality headset",
                   "drone", "data center", "3d printer", "electric car", "smartwatch"],
    "Sports": ["football match", "basketball game", "tennis match", "marathon runners",
               "cycling race", "surfing", "skateboarding", "boxing match", "climbing", "volleyball"],
    "Music": ["concert crowd", "guitarist", "piano", "drummer", "music festival",
              "vinyl records", "violin", "dj turntables", "jazz band", "synthesizer"],
    "Movies": ["cinema theater", "film camera", "movie premiere", "film set", "drive-in theater",
               "film projector", "clapperboard", "film festival", "movie theater popcorn", "film reel"],
    "Gaming": ["video game", "game controller", "arcade", "esports", "board game",
               "retro game console", "gaming setup", "pinball", "nintendo", "playstation"],
    "News": ["newspaper", "press conference", "journalist", "newsroom", "newsstand",
             "reporter microphone", "television studio", "news camera crew", "printing press"],
    "Programming": ["programming code", "source code", "software developer", "hackathon",
                    "coding laptop", "linux terminal", "python programming", "computer keyboard",
                    "server rack", "developer conference"],
    "Food": ["ramen", "sushi", "pizza", "burger", "pho", "dessert", "street food",
             "latte art", "dumplings", "tacos"],
    "Fashion and beauty": ["fashion show runway", "street style", "makeup", "sneakers", "jewelry",
                           "hairstyle", "handbag", "perfume bottle", "nail art", "fashion week"],
    "Business and finance": ["stock exchange", "office meeting", "coins", "startup office", "bank",
                             "bitcoin", "business conference", "stock market chart",
                             "shopping mall", "coworking space"],
    "Arts and culture": ["painting", "art museum", "sculpture", "street art", "ballet",
                         "pottery", "theatre stage", "calligraphy", "art gallery", "cathedral"],
    "Animal": ["cat", "dog", "bird", "elephant", "fox", "owl", "lion", "rabbit", "panda", "otter"],
    "Funny": ["funny cat", "funny dog", "funny sign", "silly face", "funny costume",
              "funny", "weird sign", "funny animal", "goofy", "prank"],
    "Science": ["microscope", "laboratory", "telescope", "nebula", "chemistry experiment",
                "dna model", "rocket launch", "fossil", "observatory", "robotics lab"],
    "Nature": ["mountain landscape", "waterfall", "forest", "sunset", "beach", "lake",
               "wildflowers", "aurora", "canyon", "rice terraces"],
    "Politics": ["parliament", "election", "protest march", "voting booth", "government building",
                 "capitol building", "campaign rally", "united nations", "town hall meeting"],
    "Anime and manga": ["anime", "manga", "cosplay", "anime figure", "akihabara",
                        "anime convention", "gundam", "manga store", "anime art", "comiket"],
}

LICENSE_NAMES = {
    "by": "CC BY", "by-sa": "CC BY-SA", "by-nd": "CC BY-ND", "by-nc": "CC BY-NC",
    "by-nc-sa": "CC BY-NC-SA", "by-nc-nd": "CC BY-NC-ND", "cc0": "CC0", "pdm": "Public Domain",
}


def openverse_page(category: str, query: str, cursor):
    page = cursor or 1
    params = urllib.parse.urlencode(
        {"q": query, "page": page, "page_size": 20, "mature": "false", "extension": "jpg,jpeg,png,webp"}
    )
    try:
        results = fetch_json("openverse", f"https://api.openverse.org/v1/images/?{params}").get("results", [])
    except urllib.error.HTTPError as error:
        # Openverse answers past the last page of a search with 400 or 401.
        if error.code in (400, 401, 404):
            return [], None
        raise

    candidates = []
    for result in results:
        title = clean_title(result.get("title"))
        license_code = (result.get("license") or "").lower()
        url = result.get("url") or ""
        if not title or license_code not in LICENSE_NAMES or not url.startswith("https://"):
            continue
        if (result.get("width") or 0) and result["width"] < 400:
            continue
        tag_names = [tag.get("name", "") for tag in result.get("tags") or []]
        version = result.get("license_version")
        creator = (result.get("creator") or "").strip() or "unknown"
        candidates.append(make_candidate(
            "openverse", result["id"], category, query, title,
            make_tags([query] + tag_names, title),
            # Openverse has no avatars; it links to the photographer's page when it can.
            make_author(creator, profile_url=result.get("creator_url")),
            result.get("foreign_landing_url") or "", url,
            (result.get("source") or result.get("provider") or "openverse").replace("_", " ").title(),
            license_name=LICENSE_NAMES[license_code] + (f" {version}" if version and license_code != "pdm" else ""),
        ))
        # Hashtags from the photo's tags count when checking for blocked words.
        candidates[-1]["_words"] = " ".join(tag_names)
    return candidates, (page + 1 if results else None)


# ----------------------------------------------------------------------------- bluesky and mastodon

# Hashtags for the social platforms. Bluesky searches them as #tags, Mastodon reads the tag
# timelines.
SOCIAL_TAGS = {
    "Technology": ["technology", "gadgets", "robotics", "electricvehicles"],
    "Sports": ["football", "basketball", "running", "cycling", "tennis"],
    "Music": ["music", "vinyl", "livemusic", "guitar"],
    "Movies": ["movies", "film", "cinema", "filmphotography"],
    "Gaming": ["gaming", "videogames", "retrogaming", "boardgames"],
    "News": ["news", "journalism", "photojournalism"],
    "Programming": ["programming", "coding", "python", "rustlang", "javascript"],
    "Food": ["food", "foodphotography", "cooking", "baking", "ramen"],
    "Fashion and beauty": ["fashion", "makeup", "streetstyle", "ootd"],
    "Business and finance": ["business", "finance", "economics", "startups"],
    "Arts and culture": ["art", "painting", "museum", "illustration"],
    "Animal": ["cats", "dogs", "birds", "caturday", "wildlife"],
    "Funny": ["funny", "humor", "memes"],
    "Science": ["science", "space", "astronomy", "astrophotography"],
    "Nature": ["nature", "naturephotography", "landscape", "hiking"],
    "Politics": ["politics", "uspol", "ukpolitics", "eupolitics"],
    "Anime and manga": ["anime", "manga", "animeart", "cosplay"],
}

# Bluesky labels for adult or graphic content, and the one authors set to stay hidden from
# logged-out viewers: none of these are reposted elsewhere.
BLUESKY_BLOCKED_LABELS = {
    "porn", "sexual", "sexual-figurative", "nudity", "graphic-media", "gore", "!hide", "!warn",
    "!no-unauthenticated",
}


def bluesky_page(category: str, query: str, cursor):
    params = {"q": f"#{query}", "sort": "top", "lang": "en", "limit": 100}
    if cursor:
        params["cursor"] = cursor
    # The public.api.bsky.app host refuses searches without a session; api.bsky.app answers.
    data = fetch_json("bluesky", "https://api.bsky.app/xrpc/app.bsky.feed.searchPosts?" + urllib.parse.urlencode(params))

    candidates = []
    for post in data.get("posts", []):
        author, record = post.get("author", {}), post.get("record", {})
        labels = {label.get("val") for label in post.get("labels", []) + author.get("labels", [])}
        # Accounts bridged in from other networks (*.brid.gy) carry their opt-outs elsewhere.
        if labels & BLUESKY_BLOCKED_LABELS or record.get("reply") or author.get("handle", "").endswith(".brid.gy"):
            continue
        embed = post.get("embed") or {}
        images = embed.get("images") or (embed.get("media") or {}).get("images") or []
        text = clean_text(record.get("text"))
        if not images or not text:
            continue
        handle = author.get("handle", "")
        rkey = post["uri"].rsplit("/", 1)[-1]
        candidates.append(make_candidate(
            "bluesky", f"{author.get('did')}/{rkey}", category, f"#{query}", text,
            make_tags([query] + (record.get("tags") or []), text),
            make_author(author.get("displayName"), f"@{handle}",
                        f"https://bsky.app/profile/{handle}", author.get("avatar")),
            f"https://bsky.app/profile/{handle}/post/{rkey}", images[0]["fullsize"], "Bluesky",
        ))
    return candidates, data.get("cursor")


def mastodon_instance() -> str:
    # Read when used: the worker's .env files load after this module is imported.
    return os.getenv("MASTODON_INSTANCE") or "mastodon.social"

# Bio markers people use to ask bots and crawlers to leave their posts alone.
MASTODON_OPT_OUT = re.compile(r"#?no(bot|bots|ai|index|search|scrape|scraping|archive)\b", re.IGNORECASE)


def mastodon_page(category: str, query: str, cursor):
    params = {"only_media": "true", "limit": 40}
    if cursor:
        params["max_id"] = cursor
    instance = mastodon_instance()
    statuses = fetch_json(
        "mastodon",
        f"https://{instance}/api/v1/timelines/tag/{urllib.parse.quote(query)}?" + urllib.parse.urlencode(params),
    )

    candidates = []
    for status in statuses:
        account = status.get("account", {})
        # Only people who switched on "include my public posts in search results" (indexable).
        if (
            account.get("indexable") is not True or account.get("noindex") or account.get("bot")
            or MASTODON_OPT_OUT.search(html_to_text(account.get("note", "")))
        ):
            continue
        if (
            status.get("visibility") != "public" or status.get("sensitive") or status.get("spoiler_text")
            or status.get("in_reply_to_id") or status.get("reblog")
            or status.get("language") != "en"
        ):
            continue
        images = [m for m in status.get("media_attachments", []) if m.get("type") == "image"]
        text = clean_text(html_to_text(status.get("content")))
        if not images or not text:
            continue
        acct = account.get("acct", "")
        # Accounts bridged in from other networks (*.brid.gy) carry their opt-outs elsewhere.
        if acct.endswith(".brid.gy"):
            continue
        if "@" not in acct:
            acct = f"{acct}@{instance}"
        avatar = account.get("avatar_static") or account.get("avatar")
        candidates.append(make_candidate(
            "mastodon", status.get("uri") or status["id"], category, f"#{query}", text,
            make_tags([query] + [tag.get("name") for tag in status.get("tags", [])], text),
            make_author(account.get("display_name"), f"@{acct}", account.get("url"),
                        None if not avatar or "missing.png" in avatar else avatar),
            status.get("url") or status.get("uri"), images[0]["url"], "Mastodon",
        ))
    return candidates, (statuses[-1]["id"] if statuses else None)


# ----------------------------------------------------------------------------- reddit

SUBREDDITS = {
    "Technology": ["technology", "gadgets", "Futurology"],
    "Sports": ["sports", "running", "climbing"],
    "Music": ["Music", "vinyl", "Guitar"],
    "Movies": ["movies", "MovieDetails", "criterion"],
    "Gaming": ["gaming", "retrogaming", "boardgames"],
    "News": ["news", "worldnews", "UpliftingNews"],
    "Programming": ["programming", "ProgrammerHumor", "webdev"],
    "Food": ["food", "Baking", "Cooking"],
    "Fashion and beauty": ["streetwear", "MakeupAddiction", "malefashion"],
    "Business and finance": ["business", "Economics", "personalfinance"],
    "Arts and culture": ["Art", "museum", "Pottery"],
    "Animal": ["aww", "Eyebleach", "birding"],
    "Funny": ["funny", "mildlyinteresting", "wholesomememes"],
    "Science": ["science", "space", "astrophotography"],
    "Nature": ["hiking", "Outdoors", "LandscapePhotography"],
    "Politics": ["politics", "geopolitics", "PoliticalDiscussion"],
    "Anime and manga": ["anime", "manga", "awwnime"],
}
_reddit_token = None


def reddit_ready():
    """Reddit blocks anonymous JSON requests: it needs a registered app's client id and secret."""
    if os.getenv("REDDIT_CLIENT_ID") and os.getenv("REDDIT_CLIENT_SECRET"):
        return None
    return "set REDDIT_CLIENT_ID and REDDIT_CLIENT_SECRET (a 'script' app from https://www.reddit.com/prefs/apps)"


def reddit_headers():
    global _reddit_token
    # Reddit asks for "<platform>:<app id>:<version> (by /u/<username>)".
    user_agent = os.getenv("REDDIT_USER_AGENT") or "linux:pingpong-demo-seeder:1.0 (educational demo)"
    if _reddit_token is None:
        basic = base64.b64encode(
            f"{os.environ['REDDIT_CLIENT_ID']}:{os.environ['REDDIT_CLIENT_SECRET']}".encode()
        ).decode()
        token = fetch_json(
            "reddit", "https://www.reddit.com/api/v1/access_token",
            headers={"Authorization": f"Basic {basic}", "User-Agent": user_agent},
            data=b"grant_type=client_credentials",
        )
        _reddit_token = token["access_token"]
    return {"Authorization": f"Bearer {_reddit_token}", "User-Agent": user_agent}


def reddit_image(post):
    if post.get("post_hint") == "image" and post.get("url", "").startswith("https://i."):
        return post["url"]
    if post.get("is_gallery"):
        for item_id in [item["media_id"] for item in (post.get("gallery_data") or {}).get("items", [])]:
            media = (post.get("media_metadata") or {}).get(item_id, {})
            if media.get("e") == "Image" and media.get("s", {}).get("u"):
                return media["s"]["u"]
    images = (post.get("preview") or {}).get("images") or []
    if images and not post.get("is_video"):
        return images[0]["source"]["url"]
    return None


def reddit_page(category: str, query: str, cursor):
    params = {"t": "month", "limit": 100, "raw_json": 1}
    if cursor:
        params["after"] = cursor
    listing = fetch_json("reddit", f"https://oauth.reddit.com/r/{query}/top?" + urllib.parse.urlencode(params),
                         headers=reddit_headers())["data"]

    posts = []
    for child in listing.get("children", []):
        post = child["data"]
        if (
            post.get("over_18") or post.get("spoiler") or post.get("stickied")
            or post.get("removed_by_category") or post.get("author") in (None, "[deleted]")
        ):
            continue
        image, text = reddit_image(post), clean_text(post.get("title"))
        if image and text:
            posts.append((post, image, text))

    # Listings leave out avatars: look them up for the whole page in one request.
    avatars = {}
    account_ids = sorted({post["author_fullname"] for post, _, _ in posts if post.get("author_fullname")})
    if account_ids:
        users = fetch_json(
            "reddit", "https://oauth.reddit.com/api/user_data_by_account_ids?ids=" + ",".join(account_ids),
            headers=reddit_headers(),
        )
        avatars = {account_id: user.get("profile_img") for account_id, user in users.items()}

    candidates = []
    for post, image, text in posts:
        name = post["author"]
        candidates.append(make_candidate(
            "reddit", post["id"], category, f"r/{query}", text,
            make_tags([query, post.get("link_flair_text") or ""], text),
            make_author(name, f"u/{name}", f"https://www.reddit.com/user/{name}",
                        avatars.get(post.get("author_fullname"))),
            "https://www.reddit.com" + post["permalink"], image, "Reddit", creator=f"u/{name}",
        ))
    return candidates, listing.get("after")


# ----------------------------------------------------------------------------- dev.to

# DEV is a developer community, so it only covers the categories it writes about.
DEVTO_TAGS = {
    "Programming": ["programming", "javascript", "python", "webdev"],
    "Technology": ["ai", "cloud", "security", "devops"],
    "Gaming": ["gamedev"],
    "Business and finance": ["career", "startup", "productivity"],
    "Science": ["datascience", "science"],
}


def devto_page(category: str, query: str, cursor):
    page = cursor or 1
    params = urllib.parse.urlencode({"tag": query, "top": 90, "per_page": 100, "page": page})
    articles = fetch_json("devto", f"https://dev.to/api/articles?{params}")

    candidates = []
    for article in articles:
        user = article.get("user") or {}
        title = clean_text(article.get("title"), 200)
        description = clean_text(article.get("description"), 300)
        # Every article has a generated social card; only real cover images make good posts.
        if not article.get("cover_image") or not title:
            continue
        text = f"{title}\n\n{description}" if description and description != title else title
        username = user.get("username", "")
        candidates.append(make_candidate(
            "devto", str(article["id"]), category, f"#{query}", text,
            make_tags([query] + (article.get("tag_list") or []), text),
            make_author(user.get("name"), f"@{username}", f"https://dev.to/{username}",
                        user.get("profile_image")),
            article.get("url") or "", article["cover_image"], "DEV Community",
        ))
    return candidates, (page + 1 if articles else None)


# ----------------------------------------------------------------------------- registry

PLATFORMS = {
    "openverse": {"queries": OPENVERSE_QUERIES, "page": openverse_page},
    "bluesky": {"queries": SOCIAL_TAGS, "page": bluesky_page},
    "mastodon": {"queries": SOCIAL_TAGS, "page": mastodon_page},
    "reddit": {"queries": SUBREDDITS, "page": reddit_page, "ready": reddit_ready},
    "devto": {"queries": DEVTO_TAGS, "page": devto_page},
}


def fetch_category(platform: str, category: str, pages: int):
    """Candidates for one category, a page of every search at a time, up to `pages` each."""
    page = PLATFORMS[platform]["page"]
    queries = PLATFORMS[platform]["queries"].get(category, [])
    cursors = {query: None for query in queries}
    finished = set()
    for _ in range(pages):
        for query in queries:
            if query in finished:
                continue
            try:
                candidates, cursors[query] = page(category, query, cursors[query])
            except urllib.error.HTTPError as error:
                print(f"  {platform} {query}: HTTP {error.code}, skipped", file=sys.stderr)
                finished.add(query)
                continue
            if cursors[query] is None:
                finished.add(query)
            yield from candidates
