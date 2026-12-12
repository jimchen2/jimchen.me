#!/usr/bin/env node
// scripts/migrate-postgres-to-redis.js
//
// One-time migration: copies every row of the old PostgreSQL `blogs` table
// into Redis, which is now the only place blogs live.
//
// Usage:   node scripts/migrate-postgres-to-redis.js
// Env:     POSTGRESQL_URL  (or POSTGRES_URL) — the existing Postgres database
//          REDIS_URL       — the target Redis database
//
// What it does:
//   1. Reads all `blogs` rows from Postgres.
//   2. Writes each post into Redis (same shape as scripts/import-blogs.js).
//   3. Removes any Redis posts that no longer exist in Postgres.
//   4. Verifies the counts match and prints a summary.
//
// Note: blog_likes, blog_views and comments stay in PostgreSQL — only the
// `blogs` table is migrated. Nothing is deleted from Postgres, so you can
// re-run this safely or fall back at any time.
const dotenv = require("dotenv");
const { Pool } = require("pg");

const redisConnect = require("../src/lib/redis");
const blogs = require("../src/lib/blogs");

async function main() {
  dotenv.config();

  const postgresUrl = process.env.POSTGRESQL_URL || process.env.POSTGRES_URL;
  if (!postgresUrl) {
    throw new Error(
      "POSTGRESQL_URL (or POSTGRES_URL) is not set. Add it to your .env (see .env.example)."
    );
  }
  if (!process.env.REDIS_URL) {
    throw new Error(
      "REDIS_URL is not set. Add it to your .env (see .env.example)."
    );
  }

  const pool = new Pool({ connectionString: postgresUrl });
  const redis = await redisConnect();

  try {
    // 1. Read everything from the old `blogs` table, oldest first so the
    //    serial ids (and therefore any historical ordering) stay stable.
    const result = await pool.query(
      `SELECT blogid, title, date, type, body, word_count,
              created_at, updated_at, preview_image, preview_text,
              markdown_hash
         FROM blogs
        ORDER BY id ASC`
    );
    const rows = result.rows;

    console.log(`Found ${rows.length} posts in PostgreSQL.`);

    // 2. Write each post into Redis, preserving the original timestamps.
    for (const row of rows) {
      if (!row.blogid) {
        console.warn(`Skipping row with empty blogid: "${row.title}"`);
        continue;
      }

      await blogs.upsertBlog(
        {
          blogid: row.blogid,
          title: row.title || "",
          date: row.date, // pg gives us a Date; upsertBlog normalises it
          type: row.type, // text[] comes back as an array
          body: row.body || "",
          word_count: row.word_count || 0,
          preview_image: row.preview_image || "",
          preview_text: row.preview_text || "",
          markdown_hash: row.markdown_hash || "",
        },
        null, // no "existing" entry: we always want to write
        {
          createdAt: row.created_at ? row.created_at.toISOString() : null,
          updatedAt: row.updated_at ? row.updated_at.toISOString() : null,
        }
      );
    }

    // 3. Drop Redis posts that no longer exist in Postgres (keeps re-runs
    //    idempotent even after rows were removed upstream).
    const pgBlogids = new Set(rows.map((row) => row.blogid).filter(Boolean));
    const redisBlogids = await blogs.getAllBlogIds();
    const stale = redisBlogids.filter((blogid) => !pgBlogids.has(blogid));
    if (stale.length) {
      await blogs.deleteBlogs(stale);
      console.log(
        `Removed ${stale.length} posts from Redis that no longer exist in PostgreSQL.`
      );
    }

    // 4. Verify.
    const redisCount = (await blogs.getAllBlogIds()).length;
    const expected = pgBlogids.size;
    if (redisCount !== expected) {
      throw new Error(
        `Verification failed: expected ${expected} posts in Redis, found ${redisCount}.`
      );
    }

    console.log(`\n=== Migration Summary ===`);
    console.log(`Posts migrated: ${expected}`);
    console.log(`Redis now holds ${redisCount} posts — verification passed.`);
    console.log(
      `\nReminder: blog_likes, blog_views and comments remain in PostgreSQL.`
    );
    console.log(
      `The app now reads blogs from Redis (REDIS_URL); you can keep the ` +
        `Postgres blogs table around as a backup.`
    );
  } finally {
    await pool.end();
    try {
      await redis.quit();
    } catch (error) {
      redis.disconnect();
    }
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
