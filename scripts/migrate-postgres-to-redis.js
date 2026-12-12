#!/usr/bin/env node
// One-time copy of the legacy PostgreSQL content and interaction tables to Redis.
// Usage: DATABASE_URL=... REDIS_URL=... npm run blog:migrate
// POSTGRESQL_URL and POSTGRES_URL are accepted as aliases for DATABASE_URL.
// This script copies data only; it does not drop or modify the PostgreSQL source.
const dotenv = require("dotenv");
const { Pool } = require("pg");
const redisConnect = require("../src/lib/redis");
const blogs = require("../src/lib/blogs");
const interactions = require("../src/lib/interactions");

const BATCH_SIZE = 500;

async function pipelineInBatches(redis, rows, enqueue) {
  for (let offset = 0; offset < rows.length; offset += BATCH_SIZE) {
    const pipeline = redis.pipeline();
    rows.slice(offset, offset + BATCH_SIZE).forEach((row) => enqueue(pipeline, row));
    const results = await pipeline.exec();
    const failed = results.find(([error]) => error);
    if (failed) throw failed[0];
  }
}

async function main() {
  dotenv.config();

  const postgresUrl =
    process.env.DATABASE_URL || process.env.POSTGRESQL_URL || process.env.POSTGRES_URL;
  if (!postgresUrl) {
    throw new Error("Set DATABASE_URL (or POSTGRESQL_URL / POSTGRES_URL) in your environment.");
  }
  if (!process.env.REDIS_URL) {
    throw new Error("Set REDIS_URL in your environment.");
  }

  const pool = new Pool({ connectionString: postgresUrl });
  let redis;
  try {
    redis = await redisConnect();

    // Copy posts first, because all interaction APIs validate the blog identity.
    const postResult = await pool.query(
      `SELECT blogid, title, date, type, body, word_count, created_at, updated_at,
              preview_image, preview_text, markdown_hash
         FROM blogs ORDER BY id ASC`
    );
    const postRows = postResult.rows;
    for (const row of postRows) {
      if (!row.blogid) continue;
      await blogs.upsertBlog(
        {
          blogid: row.blogid,
          title: row.title || "",
          date: row.date,
          type: row.type,
          body: row.body || "",
          word_count: row.word_count || 0,
          preview_image: row.preview_image || "",
          preview_text: row.preview_text || "",
          markdown_hash: row.markdown_hash || "",
        },
        null,
        {
          createdAt: row.created_at ? new Date(row.created_at).toISOString() : null,
          updatedAt: row.updated_at ? new Date(row.updated_at).toISOString() : null,
        }
      );
    }
    const pgBlogids = new Set(postRows.map((row) => row.blogid).filter(Boolean));
    const redisBlogids = await blogs.getAllBlogIds();
    const stale = redisBlogids.filter((blogid) => !pgBlogids.has(blogid));
    if (stale.length) await blogs.deleteBlogs(stale);

    // Likes are sets of client IPs, so the API can check membership and count
    // with SISMEMBER and SCARD without a database round trip.
    const likeResult = await pool.query(
      "SELECT id, blogid, user_ip FROM blog_likes ORDER BY id ASC"
    );
    const likeRows = likeResult.rows.filter((row) => row.blogid);
    for (const blogid of pgBlogids) {
      await redis.del(interactions.likesKey(blogid));
    }
    await pipelineInBatches(redis, likeRows, (pipeline, row) => {
      // Null IPs are unlikely, but preserve their count using a stable synthetic
      // member rather than dropping a legacy row.
      const member = row.user_ip || `legacy-null-ip-${row.id}`;
      pipeline.sadd(interactions.likesKey(row.blogid), member);
    });

    // View rows remain individually addressable in a Redis hash, while daily
    // sets enforce the existing one-view-per-IP-per-blog-per-day rule.
    const viewResult = await pool.query(
      `SELECT id, blogid, user_ip, referrer, viewed_at
         FROM blog_views ORDER BY id ASC`
    );
    const viewRows = viewResult.rows.filter((row) => row.blogid);
    for (const blogid of pgBlogids) {
      await redis.del(interactions.viewsKey(blogid));
      // Clear legacy daily dedupe keys too, so a rerun uses the PG source of truth.
      const dailyKeys = await redis.keys(`blog:${blogid}:views:daily:*`);
      if (dailyKeys.length) await redis.del(...dailyKeys);
    }
    await pipelineInBatches(redis, viewRows, (pipeline, row) => {
      const viewedAt = row.viewed_at
        ? new Date(row.viewed_at).toISOString()
        : new Date(0).toISOString();
      const ip = row.user_ip || `legacy-null-ip-${row.id}`;
      const record = {
        id: String(row.id),
        blogid: row.blogid,
        user_ip: row.user_ip,
        referrer: row.referrer,
        viewed_at: viewedAt,
      };
      pipeline.hset(interactions.viewsKey(row.blogid), `pg-${row.id}`, JSON.stringify(record));
      if (row.user_ip) {
        pipeline.sadd(
          interactions.dailyViewsKey(row.blogid, viewedAt.slice(0, 10)),
          row.user_ip
        );
      }
    });

    // Comments are stored as JSON records plus global/per-blog membership sets.
    const commentResult = await pool.query(
      `SELECT uuid, user_name, text, blog_id, uppointer, date, updated_at
         FROM comments ORDER BY date ASC`
    );
    const commentRows = commentResult.rows;
    const oldCommentIds = await redis.smembers(interactions.commentsKey());
    const commentBlogKeys = await redis.keys("comments:by_blog:*");
    const cleanup = redis.pipeline();
    cleanup.del(interactions.commentsKey());
    oldCommentIds.forEach((uuid) => cleanup.del(interactions.commentKey(uuid)));
    commentBlogKeys.forEach((key) => cleanup.del(key));
    await cleanup.exec();
    await pipelineInBatches(redis, commentRows, (pipeline, row) => {
      const record = {
        uuid: row.uuid,
        user_name: row.user_name || "anonymous",
        text: row.text || "",
        blog_id: row.blog_id || "",
        uppointer: Array.isArray(row.uppointer) ? row.uppointer : [],
        date: row.date ? new Date(row.date).toISOString() : new Date().toISOString(),
        updated_at: row.updated_at ? new Date(row.updated_at).toISOString() : null,
      };
      pipeline.set(interactions.commentKey(row.uuid), JSON.stringify(record));
      pipeline.sadd(interactions.commentsKey(), row.uuid);
      if (row.blog_id) pipeline.sadd(interactions.commentsByBlogKey(row.blog_id), row.uuid);
    });

    // Verify primary record totals after writing.
    const [redisPostCount, redisCommentCount] = await Promise.all([
      blogs.getAllBlogIds().then((ids) => ids.length),
      redis.scard(interactions.commentsKey()),
    ]);
    const expectedPosts = pgBlogids.size;
    if (redisPostCount !== expectedPosts) {
      throw new Error(`Post verification failed: expected ${expectedPosts}, found ${redisPostCount}.`);
    }
    if (redisCommentCount !== commentRows.length) {
      throw new Error(
        `Comment verification failed: expected ${commentRows.length}, found ${redisCommentCount}.`
      );
    }

    console.log("\n=== PostgreSQL → Redis migration complete ===");
    console.log(`Blogs: ${postRows.length}`);
    console.log(`Likes: ${likeRows.length}`);
    console.log(`Views: ${viewRows.length}`);
    console.log(`Comments: ${commentRows.length}`);
    let redisLikeCount = 0;
    let redisViewCount = 0;
    for (const blogid of pgBlogids) {
      const [likes, views] = await Promise.all([
        redis.scard(interactions.likesKey(blogid)),
        redis.hlen(interactions.viewsKey(blogid)),
      ]);
      redisLikeCount += likes;
      redisViewCount += views;
    }
    if (redisLikeCount !== likeRows.length) {
      throw new Error(`Like verification failed: expected ${likeRows.length}, found ${redisLikeCount}.`);
    }
    if (redisViewCount !== viewRows.length) {
      throw new Error(`View verification failed: expected ${viewRows.length}, found ${redisViewCount}.`);
    }

    console.log("Verified blog, like, view, and comment counts. PostgreSQL was not modified.");
    console.log("The application now uses Redis only; keep PostgreSQL until you verify the migration.");
  } finally {
    await pool.end();
    if (redis) {
      try {
        await redis.quit();
      } catch {
        redis.disconnect();
      }
    }
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
