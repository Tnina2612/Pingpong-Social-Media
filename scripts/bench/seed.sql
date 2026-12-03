-- Synthetic benchmark dataset for the feed and profile endpoints. Run only against a throwaway
-- database (scripts/bench/run.sh creates one); it is not idempotent.
--
-- Scale: 5,000 users, 100,000 posts (about 95% published with 384-dimension vectors), about
-- 45,000 accepted friendships, about 500,000 likes, 200,000 comments, 10,000 image attachments.
-- Vectors are clustered around 17 topic centroids so similarity search behaves like real
-- topical embeddings rather than uniform noise. Every user shares one password hash, copied
-- into tmp_hash by run.sh before this script runs.
--
-- Bulk-load settings: foreign-key triggers are skipped (session_replication_role = replica)
-- because every reference below is generated from existing rows.
\timing on
SET session_replication_role = replica;
SET synchronous_commit = off;
SELECT setseed(0.42);
INSERT INTO "Category"(id, name) SELECT gen_random_uuid()::text, n FROM unnest(ARRAY['Technology','Sports','Music','Movies','Gaming','News','Programming','Food','Fashion and beauty','Business and finance','Arts and culture','Animal','Funny','Science','Nature','Politics','Anime and manga']) n;
CREATE TABLE b_cat AS SELECT row_number() OVER (ORDER BY name)::int AS idx, id, name FROM "Category";
CREATE TABLE b_centroid AS SELECT idx, (SELECT array_agg((random() - 0.5)::real) FROM generate_series(1, 384 + 0 * idx)) AS v FROM b_cat;
INSERT INTO "Community"(id, name, "clusterId") SELECT gen_random_uuid()::text, 'Cluster ' || g, g FROM generate_series(0, 19) g;
WITH cats AS (SELECT array_agg(name ORDER BY idx) n FROM b_cat), comms AS (SELECT array_agg(id) ids FROM "Community")
INSERT INTO "User"(id, "updatedAt", email, username, password, "isActivated", "selectedCategories", "communityId")
SELECT gen_random_uuid()::text, now(), 'bench' || g || '@bench.test', 'bench_' || g, (SELECT h FROM tmp_hash), true,
       ARRAY[cats.n[1 + floor(random() * 17)::int], cats.n[1 + floor(random() * 17)::int], cats.n[1 + floor(random() * 17)::int]],
       comms.ids[1 + floor(random() * 20)::int]
FROM generate_series(1, 5000) g, cats, comms;
UPDATE "User" u SET "interestVector" = (SELECT array_agg(c.v[i] + ((random() - 0.5) * 0.6)::real ORDER BY i)::vector FROM generate_series(1, 384) i)
FROM b_cat k JOIN b_centroid c ON c.idx = k.idx WHERE k.name = u."selectedCategories"[1] AND random() < 0.9;
CREATE TABLE b_uids AS SELECT array_agg(id) ids FROM "User";
INSERT INTO "Post"(id, "createdAt", "updatedAt", "authorId", content, status)
SELECT gen_random_uuid()::text, now() - random() * interval '30 days', now(), u.ids[1 + floor(random() * 5000)::int], 'Benchmark post ' || g,
       (CASE WHEN random() < 0.95 THEN 'PUBLISHED' ELSE 'PENDING' END)::"PostStatus"
FROM generate_series(1, 100000) g, b_uids u;
UPDATE "Post" SET "updatedAt" = "createdAt";
CREATE TABLE b_post_cat AS SELECT id AS post_id, 1 + floor(random() * 17)::int AS idx FROM "Post";
UPDATE "Post" p SET "contentVector" = (SELECT array_agg(c.v[i] + ((random() - 0.5) * 0.6)::real ORDER BY i)::vector FROM generate_series(1, 384) i)
FROM b_post_cat pc JOIN b_centroid c ON c.idx = pc.idx WHERE pc.post_id = p.id AND p.status = 'PUBLISHED';
INSERT INTO "_CategoryToPost"("A", "B") SELECT k.id, pc.post_id FROM b_post_cat pc JOIN b_cat k ON k.idx = pc.idx;
INSERT INTO "_CategoryToPost"("A", "B") SELECT k.id, pc.post_id FROM b_post_cat pc JOIN b_cat k ON k.idx = 1 + ((pc.idx + floor(random() * 16)::int) % 17) WHERE random() < 0.4 ON CONFLICT DO NOTHING;
INSERT INTO "Friendship"(id, "createdAt", status, "requesterId", "receiverId")
SELECT gen_random_uuid()::text, now(), (CASE WHEN random() < 0.9 THEN 'ACCEPTED' ELSE 'PENDING' END)::"FriendshipStatus", a, b
FROM (SELECT u.ids[1 + floor(random() * 5000)::int] a, u.ids[1 + floor(random() * 5000)::int] b FROM generate_series(1, 50000), b_uids u) x WHERE a <> b ON CONFLICT DO NOTHING;
CREATE TABLE b_pids AS SELECT array_agg(id) ids, count(*)::int n FROM "Post" WHERE status = 'PUBLISHED';
INSERT INTO "Like"(id, "createdAt", "userId", "postId", "targetType")
SELECT gen_random_uuid()::text, now(), u.ids[1 + floor(random() * 5000)::int], p.ids[1 + floor(random() * p.n)::int], 'POST'
FROM generate_series(1, 500000), b_uids u, b_pids p ON CONFLICT DO NOTHING;
INSERT INTO "Comment"(id, "createdAt", "updatedAt", "authorId", "postId", content)
SELECT gen_random_uuid()::text, now(), now(), u.ids[1 + floor(random() * 5000)::int], p.ids[1 + floor(random() * p.n)::int], 'Benchmark comment'
FROM generate_series(1, 200000), b_uids u, b_pids p;
INSERT INTO "Attachment"(id, "createdAt", url, "publicId", type, filename, "mimeType", size, status, "postId")
SELECT gen_random_uuid()::text, now(), 'https://res.cloudinary.com/demo/image/upload/bench.jpg', 'bench/' || g, 'IMAGE', 'bench.jpg', 'image/jpeg', 120000, 'USED', p.ids[1 + floor(random() * p.n)::int]
FROM generate_series(1, 10000) g, b_pids p;
ANALYZE;
SELECT (SELECT count(*) FROM "User") users, (SELECT count(*) FROM "Post") posts, (SELECT count(*) FROM "Post" WHERE "contentVector" IS NOT NULL) vectorized,
       (SELECT count(*) FROM "Friendship" WHERE status = 'ACCEPTED') friendships, (SELECT count(*) FROM "Like") likes, (SELECT count(*) FROM "Comment") comments,
       pg_size_pretty(pg_database_size('bench')) db_size;
