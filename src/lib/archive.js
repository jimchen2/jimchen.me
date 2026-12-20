// archive.js
// Data helpers for the /archive page: every published post, grouped by year,
// plus every tag with the number of posts that carry it.
// Blogs live in Redis — see src/lib/blogs.js for the key layout.
import blogs from "@/lib/blogs";

/**
 * Normalises a `type` value into a clean list of tag slugs.
 * Redis stores `type` as a JSON array of strings, but older data (and
 * defensive parsing) may show up as a comma-separated string, so both shapes
 * are handled. Empty / whitespace tags are dropped.
 */
export function normaliseTags(type) {
  let raw = [];

  if (Array.isArray(type)) {
    raw = type;
  } else if (typeof type === "string") {
    raw = type.split(",");
  }

  const seen = new Set();
  const tags = [];

  raw.forEach((tag) => {
    if (typeof tag !== "string") return;
    const trimmed = tag.trim();
    if (!trimmed) return;
    const key = trimmed.toLowerCase();
    if (seen.has(key)) return;
    seen.add(key);
    tags.push(trimmed);
  });

  return tags;
}

/**
 * Formats a post date the same way the blog index does ("Mar 14, 2021").
 * Posts dated 9999-12-31 are the site's "current" placeholder; they stay in
 * their own bucket so the real years read cleanly.
 */
export const UNDATED_YEAR = 9999;

export function formatArchiveDate(value) {
  if (!value) return "";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";

  if (date.getUTCFullYear() === UNDATED_YEAR) return "Current";

  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "2-digit",
    year: "numeric",
    timeZone: "UTC",
  });
}

/**
 * Fetches every published post (newest first) and groups it by year.
 * Returns both the flat list and the year buckets the page renders.
 */
export async function getArchiveByYear(prefetchedRows = null) {
  const rows = prefetchedRows ?? (await blogs.getArchiveBlogs());

  // Same order as the old SQL: `ORDER BY date DESC NULLS LAST, id DESC`
  // (the serial `id` is replaced by `blogid`, the Redis identity).
  rows.sort((a, b) => {
    const aMs = a.date ? new Date(a.date).getTime() : null;
    const bMs = b.date ? new Date(b.date).getTime() : null;

    if (aMs === null && bMs !== null) return 1; // nulls last
    if (bMs === null && aMs !== null) return -1;
    if (aMs !== bMs) return (bMs ?? 0) - (aMs ?? 0); // date DESC

    if (a.blogid < b.blogid) return 1; // id DESC tie-break
    if (a.blogid > b.blogid) return -1;
    return 0;
  });

  const posts = rows.map((row) => {
    const date = row.date ? new Date(row.date) : null;
    const isValidDate = date && !Number.isNaN(date.getTime());

    return {
      blogid: row.blogid,
      title: row.title,
      // A single serialisable string keeps getServerSideProps happy.
      date: isValidDate ? date.toISOString() : null,
      displayDate: formatArchiveDate(row.date),
      year: isValidDate ? date.getUTCFullYear() : null,
      hasDate: isValidDate,
      wordCount: row.word_count ?? null,
      tags: normaliseTags(row.type),
    };
  });

  const order = [];
  const byYear = new Map();

  posts.forEach((post) => {
    // Posts without a usable date still need to be reachable.
    const key = post.year ?? "Undated";

    if (!byYear.has(key)) {
      byYear.set(key, []);
      order.push(key);
    }

    byYear.get(key).push(post);
  });

  return {
    years: order.map((key) => {
      // Undated posts and the 9999 "current" placeholder sort last, since they
      // are the site's fallback buckets rather than real publication years.
      const isPlaceholder = key === "Undated" || key === UNDATED_YEAR;

      return {
        year: key,
        // Both fallback buckets read as "Undated" — a literal 9999 heading
        // would just look like a bug.
        label: isPlaceholder ? "Undated" : String(key),
        isPlaceholder,
        posts: byYear.get(key),
      };
    }),
    posts,
    totalPosts: posts.length,
  };
}

/**
 * Counts how many posts carry each tag. Posts are de-duplicated per tag so a
 * post that lists the same tag twice only counts once.
 */
export async function getArchiveTagCounts(prefetchedRows = null) {
  const rows = prefetchedRows ?? (await blogs.getArchiveBlogs());

  const counts = new Map();

  rows.forEach((row) => {
    normaliseTags(row.type).forEach((tag) => {
      const key = tag.toLowerCase();
      const existing = counts.get(key);

      if (existing) {
        existing.count += 1;
      } else {
        counts.set(key, { tag, count: 1 });
      }
    });
  });

  return Array.from(counts.values()).sort(
    (a, b) => b.count - a.count || a.tag.localeCompare(b.tag)
  );
}

/** Everything the archive page needs, from a single catalog fetch. */
export async function getArchiveData() {
  // Fetch once and share the rows — the year grouping and the tag counts
  // used to each re-read the hash of every post.
  const rows = await blogs.getArchiveBlogs();
  const [{ years, totalPosts }, tags] = await Promise.all([
    getArchiveByYear(rows),
    getArchiveTagCounts(rows),
  ]);

  return { years, tags, totalPosts };
}
