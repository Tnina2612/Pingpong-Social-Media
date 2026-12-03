# Stage-level profiling of the ML worker's per-post pipeline. Run inside the ml-worker container:
#   docker cp scripts/bench/ml-profile.py pingpong_ml_worker:/tmp/ && docker exec -e HF_HUB_OFFLINE=1 pingpong_ml_worker python /tmp/ml-profile.py
import csv, glob, resource, statistics, time
import numpy as np, torch
torch.set_num_threads(2)  # approximate a 2 vCPU production VM
from transformers import pipeline
from sentence_transformers import SentenceTransformer

CATEGORIES = ["Technology", "Sports", "Music", "Movies", "Gaming", "News", "Programming", "Food", "Fashion and beauty",
              "Business and finance", "Arts and culture", "Animal", "Funny", "Science", "Nature", "Politics", "Anime and manga"]
texts = []
for path in sorted(glob.glob("seed-data/public-Post-selection*.csv")):
    with open(path, encoding="utf-8") as f:
        for row in csv.DictReader(f):
            c = (row.get("content") or "").strip()
            if len(c) > 20: texts.append(c)
print(f"seed posts with content: {len(texts)}; median length {statistics.median(len(t) for t in texts):.0f} chars")
sample = texts[:40]

def timed(fn):
    t = time.perf_counter(); r = fn(); return r, (time.perf_counter() - t) * 1000

tox, t_tox_load = timed(lambda: pipeline("text-classification", model="unitary/toxic-bert"))
emb, t_emb_load = timed(lambda: SentenceTransformer("all-MiniLM-L6-v2"))
zs, t_zs_load = timed(lambda: pipeline("zero-shot-classification", model="cross-encoder/nli-distilroberta-base", device=-1))
print(f"model load (warm disk cache): toxicity {t_tox_load:.0f} ms, embedding {t_emb_load:.0f} ms, zero-shot {t_zs_load:.0f} ms")
for t in sample[:3]: tox(t); emb.encode(t); zs(t, CATEGORIES)  # warm-up

stage = {"toxicity": [], "embedding": [], "zero_shot": [], "embedding_category": []}
label_vecs = emb.encode(CATEGORIES, normalize_embeddings=True)
assigned_counts, agree = [], 0
for t in sample:
    _, ms = timed(lambda: tox(t)[0]); stage["toxicity"].append(ms)
    v, ms = timed(lambda: emb.encode(t, normalize_embeddings=True)); stage["embedding"].append(ms)
    res, ms = timed(lambda: zs(t, CATEGORIES)); stage["zero_shot"].append(ms)
    assigned_counts.append(sum(1 for s in res["scores"] if s >= 0.5))
    top_emb, ms = timed(lambda: CATEGORIES[int(np.argmax(label_vecs @ v))]); stage["embedding_category"].append(ms)
    agree += top_emb == res["labels"][0]
total = [a + b + c for a, b, c in zip(stage["toxicity"], stage["embedding"], stage["zero_shot"])]
for k, v in stage.items(): print(f"  {k:<20} median {statistics.median(v):8.2f} ms   p95 {sorted(v)[int(0.95*len(v))-1]:8.2f} ms")
print(f"  current per-post total (tox+emb+zero-shot) median {statistics.median(total):.0f} ms -> ~{1000/statistics.median(total):.1f} posts/s per worker")
print(f"  zero-shot share of per-post time: {100*statistics.median(stage['zero_shot'])/statistics.median(total):.0f}%")
print(f"  zero-shot posts with >=1 category at threshold 0.5: {sum(c>0 for c in assigned_counts)}/{len(sample)}; with >=2: {sum(c>1 for c in assigned_counts)}/{len(sample)}")
print(f"  embedding-similarity top-1 agrees with zero-shot top-1: {agree}/{len(sample)}")

batch = (texts * 3)[:256]
_, t_single = timed(lambda: [emb.encode(t) for t in batch])
_, t_batch = timed(lambda: emb.encode(batch, batch_size=64))
print(f"embedding 256 posts: one-by-one {t_single:.0f} ms ({256000/t_single:.0f}/s), batched x64 {t_batch:.0f} ms ({256000/t_batch:.0f}/s), speedup {t_single/t_batch:.1f}x")
print(f"peak RSS with all three models loaded: {resource.getrusage(resource.RUSAGE_SELF).ru_maxrss/1024:.0f} MB")
