// blogs.js
// Blog storage layer — blog posts live in Redis.
//
// Redis schema (all keys are plain strings, no namespaces beyond the
// prefixes below):
//
//   blogs                    SET     every blogid
//   blog:{blogid}            HASH    metadata + preview (no body)
//   blog:{blogid}:body       STRING  rendered HTML body
//   blogs:by_date            ZSET    blogid -> date epoch ms (0 if undated)
//   blogs:by_words           ZSET    blogid -> word_count
//   blogs:by_type:{type}     SET     blogids carrying that tag
//   blogs:types              SET     every tag currently in use
//
// The body is kept in its own key so list/archive/sitemap reads never have
// to fetch full HTML for every post. Search is the only read that needs
// bodies for all posts, and it fetches them in one pipeline.
//
// Hash fields (all strings, mirroring the old `blogs` table columns):
//   blogid, title, date (ISO string or ""), type (JSON array string),
//   word_count, preview_image, preview_text, markdown_hash,
//   unlisted ("1" or ""), created_at (ISO), updated_at (ISO)
//
// Reads return plain objects shaped like the old PostgreSQL rows
// ({ blogid, title, date, type, word_count, preview_image, preview_text,
// markdown_hash, created_at, updated_at, body? }) so callers keep working
// with minimal changes. `date` is an ISO string (or null); `type` is an
// array. There is no serial `id` in Redis — `blogid` is the identity.
const redisConnect = require("./redis");

const BLOGS_KEY = "blogs";
const BY_DATE_KEY = "blogs:by_date";
const BY_WORDS_KEY = "blogs:by_words";
const TYPES_KEY = "blogs:types";

function blogKey(blogid) {
  return `blog:${blogid}`;
}

function blogBodyKey(blogid) {
  return `blog:${blogid}:body`;
}

function typeKey(type) {
  return `blogs:by_type:${type}`;
}

/** Normalises a stored `type` value into an array of tags. */
function parseType(raw) {
  if (Array.isArray(raw)) {
    return raw.filter((t) => typeof t === "string" && t.trim() !== "");
  }
  if (typeof raw !== "string" || raw.trim() === "") {
    return [];
  }
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed.filter((t) => typeof t === "string" && t.trim() !== "");
    }
  } catch {}
  // Fall back to the old comma-separated shape.
  return raw
    .split(",")
    .map((t) => t.trim())
    .filter(Boolean);
}

/** Converts a Redis hash into a normalised post object (or null if empty). */
function parseBlogHash(hash) {
  if (!hash || !hash.blogid) {
    return null;
  }

  const date = hash.date ? new Date(hash.date) : null;
  const hasValidDate = date && !Number.isNaN(date.getTime());

  return {
    blogid: hash.blogid,
    title: hash.title || "",
    date: hasValidDate ? date.toISOString() : null,
    type: parseType(hash.type),
    word_count: hash.word_count ? parseInt(hash.word_count, 10) || 0 : 0,
    preview_image: hash.preview_image || "",
    preview_text: hash.preview_text || "",
    markdown_hash: hash.markdown_hash || "",
    unlisted: hash.unlisted === "1" || hash.unlisted === "true",
    created_at: hash.created_at || null,
    updated_at: hash.updated_at || null,
  };
}

/** Fetches and parses the hashes for the given blogids (one pipeline). */
async function fetchPosts(redis, blogids) {
  if (!blogids.length) {
    return [];
  }

  const pipeline = redis.pipeline();
  blogids.forEach((blogid) => pipeline.hgetall(blogKey(blogid)));
  const results = await pipeline.exec();

  const posts = [];
  results.forEach(([, hash]) => {
    const post = parseBlogHash(hash);
    if (post) {
      posts.push(post);
    }
  });
  return posts;
}

/** Attaches HTML bodies to posts (one pipeline). Mutates and returns posts. */
async function attachBodies(redis, posts) {
  if (!posts.length) {
    return posts;
  }

  const pipeline = redis.pipeline();
  posts.forEach((post) => pipeline.get(blogBodyKey(post.blogid)));
  const results = await pipeline.exec();

  results.forEach(([ , body], i) => {
    posts[i].body = body || "";
  });
  return posts;
}

/** Every blogid currently stored. */
async function getAllBlogIds() {
  const redis = await redisConnect();
  return redis.smembers(BLOGS_KEY);
}

/** Listed posts by default (metadata + preview, no body unless requested). */
async function getAllBlogs({ includeBody = false, includeUnlisted = false } = {}) {
  const redis = await redisConnect();
  const blogids = await redis.smembers(BLOGS_KEY);
  const allPosts = await fetchPosts(redis, blogids);
  const posts = includeUnlisted ? allPosts : allPosts.filter((post) => !post.unlisted);
  if (includeBody) {
    await attachBodies(redis, posts);
  }
  return posts;
}

/** The archive intentionally includes unlisted posts. */
async function getArchiveBlogs() {
  return getAllBlogs({ includeUnlisted: true });
}

/** A single post including its HTML body, or null when it does not exist. */
async function getBlogById(blogid) {
  const redis = await redisConnect();
  const [hash, body] = await Promise.all([
    redis.hgetall(blogKey(blogid)),
    redis.get(blogBodyKey(blogid)),
  ]);

  const post = parseBlogHash(hash);
  if (!post) {
    return null;
  }
  post.body = body || "";
  return post;
}

/** Whether a post with this blogid exists (used e.g. to validate comments). */
async function blogExists(blogid) {
  if (!blogid) {
    return false;
  }
  const redis = await redisConnect();
  return (await redis.sismember(BLOGS_KEY, blogid)) === 1;
}

// ---------------------------------------------------------------------------
// Sorting / filtering helpers (in-memory; the blog is small enough that
// fetching all hashes per request is fine, and it keeps every sort/filter
// combination correct — including null-date handling).
// ---------------------------------------------------------------------------

function dateMs(post) {
  if (!post.date) {
    return null;
  }
  const ms = new Date(post.date).getTime();
  return Number.isNaN(ms) ? null : ms;
}

function compareBlogid(a, b) {
  if (a.blogid < b.blogid) return -1;
  if (a.blogid > b.blogid) return 1;
  return 0;
}

/**
 * Sorts posts. Every sort ends with a `blogid` tie-breaker in the same
 * direction as the primary sort (mirroring the old `id` tie-breaker), so
 * pagination boundaries are stable between requests. Undated posts always
 * sort last, in both directions.
 */
function sortPosts(posts, sort = "date_latest", searchterm = null) {
  const sorted = [...posts];

  if (searchterm) {
    const term = searchterm.toLowerCase();
    const isTitleMatch = (post) =>
      (post.title || "").toLowerCase().replace(/-/g, " ").includes(term);

    sorted.sort((a, b) => {
      const titleDiff = Number(isTitleMatch(a)) - Number(isTitleMatch(b));
      if (titleDiff !== 0) {
        return titleDiff; // title matches first
      }
      const aMs = dateMs(a);
      const bMs = dateMs(b);
      if (aMs !== bMs) {
        if (aMs === null) return 1;
        if (bMs === null) return -1;
        return bMs - aMs;
      }
      return compareBlogid(b, a);
    });
    return sorted;
  }

  switch (sort) {
    case "date_oldest":
      sorted.sort((a, b) => {
        const aMs = dateMs(a);
        const bMs = dateMs(b);
        if (aMs !== bMs) {
          if (aMs === null) return 1;
          if (bMs === null) return -1;
          return aMs - bMs;
        }
        return compareBlogid(a, b);
      });
      break;
    case "most_words":
      sorted.sort(
        (a, b) =>
          (b.word_count || 0) - (a.word_count || 0) || compareBlogid(b, a)
      );
      break;
    case "least_words":
      sorted.sort(
        (a, b) =>
          (a.word_count || 0) - (b.word_count || 0) || compareBlogid(a, b)
      );
      break;
    case "date_latest":
    default:
      sorted.sort((a, b) => {
        const aMs = dateMs(a);
        const bMs = dateMs(b);
        if (aMs !== bMs) {
          if (aMs === null) return 1;
          if (bMs === null) return -1;
          return bMs - aMs;
        }
        return compareBlogid(b, a);
      });
      break;
  }

  return sorted;
}

/** Case-insensitive substring match on title (hyphens as spaces) or body. */
function matchesSearch(post, searchterm) {
  const term = searchterm.toLowerCase();
  const title = (post.title || "").toLowerCase().replace(/-/g, " ");
  if (title.includes(term)) {
    return true;
  }
  return (post.body || "").toLowerCase().includes(term);
}

/** Applies the type filter and (when searching) the search filter. */
function filterPosts(posts, { type = null, searchterm = null } = {}) {
  let filtered = posts;

  if (type) {
    filtered = filtered.filter((post) => post.type.includes(type));
  }

  if (searchterm) {
    filtered = filtered.filter((post) => matchesSearch(post, searchterm));
  }

  return filtered;
}

// ---------------------------------------------------------------------------
// Read API (mirrors the old PostgreSQL queries)
// ---------------------------------------------------------------------------

/**
 * Blog previews for the index page: filtered, sorted and paginated.
 * When searching, rows include `body` (needed to build the snippet);
 * otherwise they carry the pre-made `preview_text` and no body.
 */
async function fetchBlogPreviews(
  start,
  count,
  type = null,
  sort = "date_latest",
  searchterm = null
) {
  const posts = await getAllBlogs({ includeBody: Boolean(searchterm) });
  const filtered = filterPosts(posts, { type, searchterm });
  const sorted = sortPosts(filtered, sort, searchterm);
  return sorted.slice(start, start + count);
}

/** Total matching posts + page count for the active filters/search. */
async function calculatePaginationInfo(
  count = 10,
  type = null,
  searchterm = null
) {
  const posts = await getAllBlogs({ includeBody: Boolean(searchterm) });
  const totalBlogs = filterPosts(posts, { type, searchterm }).length;
  const totalPages = Math.ceil(totalBlogs / count);
  return { totalBlogs, totalPages };
}

/** Every tag with the number of posts carrying it (count desc, tag asc). */
function countBlogTypes(posts) {
  const counts = new Map();

  posts.forEach((post) => {
    post.type.forEach((tag) => {
      counts.set(tag, (counts.get(tag) || 0) + 1);
    });
  });

  return Array.from(counts.entries())
    .map(([type, count]) => ({ type, count }))
    .sort((a, b) => b.count - a.count || a.type.localeCompare(b.type));
}

async function getBlogTypesWithCounts() {
  return countBlogTypes(await getAllBlogs());
}

/**
 * Everything the blog index needs, from a SINGLE catalog read: the page of
 * previews, the pagination totals for the active filter/search, and the
 * tag counts. This replaces the old pattern where the preview API ran
 * fetchBlogPreviews + calculatePaginationInfo + getBlogTypesWithCounts as
 * three separate calls — each of which re-fetched the hash of every post
 * (and, when searching, the full HTML body of every post). One call here
 * is one SMEMBERS + one pipelined HGETALL pass (plus one pipelined body
 * fetch, only when searching).
 */
async function getBlogPreviewPage(
  start,
  count,
  type = null,
  sort = "date_latest",
  searchterm = null
) {
  const posts = await getAllBlogs({ includeBody: Boolean(searchterm) });
  const filtered = filterPosts(posts, { type, searchterm });
  const sorted = sortPosts(filtered, sort, searchterm);

  return {
    posts: sorted.slice(start, start + count),
    totalBlogs: filtered.length,
    totalPages: Math.ceil(filtered.length / count),
    types: countBlogTypes(posts),
  };
}

/** The `limit` most recent posts, with bodies (for the RSS feed). */
async function getRecentBlogs(limit = 15) {
  const posts = await getAllBlogs();
  const sorted = sortPosts(posts, "date_latest");
  const recent = sorted.slice(0, limit);
  const redis = await redisConnect();
  return attachBodies(redis, recent);
}

/** All posts for the sitemap (blogid + date), newest first. */
async function getSitemapBlogs() {
  const posts = await getAllBlogs();
  return sortPosts(posts, "date_latest").map((post) => ({
    blogid: post.blogid,
    date: post.date,
  }));
}

// ---------------------------------------------------------------------------
// Write API (used by scripts/import-blogs.js)
// ---------------------------------------------------------------------------

/**
 * Snapshot of what is currently stored, keyed by blogid:
 * Map<blogid, { markdown_hash, created_at, type }>.
 * The import script uses this to skip unchanged posts, preserve
 * `created_at`, and clean up tag indexes when tags change.
 */
async function getExistingBlogHashes() {
  const redis = await redisConnect();
  const blogids = await redis.smembers(BLOGS_KEY);
  const posts = await fetchPosts(redis, blogids);

  return new Map(
    posts.map((post) => [
      post.blogid,
      {
        markdown_hash: post.markdown_hash,
        created_at: post.created_at,
        type: post.type,
      },
    ])
  );
}

/**
 * Inserts or updates a post and all of its indexes.
 *
 * @param {object} post  { blogid, title, date (Date|string|null), type
 *   (array), body, word_count, preview_image, preview_text, markdown_hash }
 * @param {object} [existing]  previous { created_at, type } from
 *   getExistingBlogHashes(), when updating.
 * @param {object} [timestamps]  optional { createdAt, updatedAt } overrides
 *   to preserve original timestamps when re-importing.
 */
async function upsertBlog(post, existing = null, timestamps = {}) {
  const redis = await redisConnect();

  const dateObj = post.date ? new Date(post.date) : null;
  const hasValidDate = dateObj && !Number.isNaN(dateObj.getTime());
  const dateIso = hasValidDate ? dateObj.toISOString() : "";
  const dateScore = hasValidDate ? dateObj.getTime() : 0;
  const tags = parseType(post.type);

  const nowIso = new Date().toISOString();
  const createdAt =
    timestamps.createdAt || existing?.created_at || nowIso;
  const updatedAt = timestamps.updatedAt || nowIso;

  const pipeline = redis.pipeline();

  pipeline.hset(blogKey(post.blogid), {
    blogid: post.blogid,
    title: post.title || "",
    date: dateIso,
    type: JSON.stringify(tags),
    word_count: String(post.word_count || 0),
    preview_image: post.preview_image || "",
    preview_text: post.preview_text || "",
    markdown_hash: post.markdown_hash || "",
    unlisted: post.unlisted ? "1" : "",
    created_at: createdAt,
    updated_at: updatedAt,
  });
  pipeline.set(blogBodyKey(post.blogid), post.body || "");
  pipeline.sadd(BLOGS_KEY, post.blogid);
  pipeline.zadd(BY_DATE_KEY, dateScore, post.blogid);
  pipeline.zadd(BY_WORDS_KEY, post.word_count || 0, post.blogid);

  // Tag indexes: add new tags, remove tags the post no longer carries.
  const oldTags = existing?.type || [];
  tags.forEach((tag) => {
    pipeline.sadd(typeKey(tag), post.blogid);
    pipeline.sadd(TYPES_KEY, tag);
  });
  oldTags
    .filter((tag) => !tags.includes(tag))
    .forEach((tag) => pipeline.srem(typeKey(tag), post.blogid));

  await pipeline.exec();

  // Drop tag indexes that became empty so `blogs:types` stays accurate.
  const removedTags = oldTags.filter((tag) => !tags.includes(tag));
  if (removedTags.length) {
    const check = redis.pipeline();
    removedTags.forEach((tag) => check.scard(typeKey(tag)));
    const results = await check.exec();
    const cleanup = redis.pipeline();
    results.forEach(([, count], i) => {
      if (count === 0) {
        cleanup.del(typeKey(removedTags[i]));
        cleanup.srem(TYPES_KEY, removedTags[i]);
      }
    });
    await cleanup.exec();
  }
}

/** Removes posts (and their index entries) that no longer exist. */
async function deleteBlogs(blogids) {
  if (!blogids.length) {
    return;
  }

  const redis = await redisConnect();
  const existing = await getExistingBlogHashes();

  const pipeline = redis.pipeline();
  blogids.forEach((blogid) => {
    pipeline.del(blogKey(blogid));
    pipeline.del(blogBodyKey(blogid));
    pipeline.srem(BLOGS_KEY, blogid);
    pipeline.zrem(BY_DATE_KEY, blogid);
    pipeline.zrem(BY_WORDS_KEY, blogid);

    (existing.get(blogid)?.type || []).forEach((tag) => {
      pipeline.srem(typeKey(tag), blogid);
    });
  });
  await pipeline.exec();

  // Drop tag indexes that became empty.
  const affectedTags = new Set();
  blogids.forEach((blogid) => {
    (existing.get(blogid)?.type || []).forEach((tag) => affectedTags.add(tag));
  });

  if (affectedTags.size) {
    const tags = [...affectedTags];
    const check = redis.pipeline();
    tags.forEach((tag) => check.scard(typeKey(tag)));
    const results = await check.exec();
    const cleanup = redis.pipeline();
    results.forEach(([, count], i) => {
      if (count === 0) {
        cleanup.del(typeKey(tags[i]));
        cleanup.srem(TYPES_KEY, tags[i]);
      }
    });
    await cleanup.exec();
  }
}

module.exports = {
  // keys (shared with the import/migration scripts)
  BLOGS_KEY,
  BY_DATE_KEY,
  BY_WORDS_KEY,
  TYPES_KEY,
  blogKey,
  blogBodyKey,
  typeKey,
  // reads
  getAllBlogIds,
  getAllBlogs,
  getArchiveBlogs,
  getBlogById,
  blogExists,
  fetchBlogPreviews,
  calculatePaginationInfo,
  getBlogTypesWithCounts,
  getBlogPreviewPage,
  getRecentBlogs,
  getSitemapBlogs,
  // writes
  getExistingBlogHashes,
  upsertBlog,
  deleteBlogs,
};
