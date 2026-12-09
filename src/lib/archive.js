// archive.js
// Data helpers for the /archive page: every published post, grouped by year,
// plus every tag with the number of posts that carry it.
import dbConnect from "@/lib/dbConnect";

/**
 * Normalises a `type` column value into a clean list of tag slugs.
 * The column is `text[]`, but older rows have shown up as comma-separated
 * strings, so both shapes are handled. Empty / whitespace tags are dropped.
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
 * Rows dated 9999-12-31 are the site's "current" placeholder; they stay in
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
export async function getArchiveByYear() {
  const pool = await dbConnect();

  const result = await pool.query(
    `SELECT blogid, title, date, type, word_count
       FROM blogs
      ORDER BY date DESC NULLS LAST, id DESC`
  );

  const posts = result.rows.map((row) => {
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
      // Undated rows and the 9999 "current" placeholder sort last, since they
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
 * row that lists the same tag twice only counts once.
 */
export async function getArchiveTagCounts() {
  const pool = await dbConnect();

  const result = await pool.query(
    `SELECT type
       FROM blogs
      WHERE type IS NOT NULL`
  );

  const counts = new Map();

  result.rows.forEach((row) => {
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

/**
 * Builds the "tags by year" chart data from the flat post list.
 *
 * Everything here is derived from the rows just fetched from the database —
 * nothing is hardcoded, so the chart always matches the archive above it and
 * updates itself as posts are added. Only real publication years are charted;
 * undated / "Current" placeholder rows are excluded (they are counted in
 * `undatedPosts` so the page can say so).
 */
export function buildTagYearChart(posts, { topTagLimit = 15 } = {}) {
  const charted = posts.filter(
    (post) => post.year != null && post.year !== UNDATED_YEAR
  );

  // Oldest → newest, so the chart reads as a timeline.
  const years = [...new Set(charted.map((post) => post.year))].sort(
    (a, b) => a - b
  );
  const yearIndex = new Map(years.map((year, i) => [year, i]));

  const postsPerYear = years.map(() => 0);
  const tagMap = new Map(); // lowercased tag -> { tag, total, counts: number[] }

  charted.forEach((post) => {
    postsPerYear[yearIndex.get(post.year)] += 1;

    post.tags.forEach((tag) => {
      const key = tag.toLowerCase();
      let entry = tagMap.get(key);

      if (!entry) {
        entry = { tag, total: 0, counts: years.map(() => 0) };
        tagMap.set(key, entry);
      }

      entry.total += 1;
      entry.counts[yearIndex.get(post.year)] += 1;
    });
  });

  const byTotal = (a, b) => b.total - a.total || a.tag.localeCompare(b.tag);
  const allTags = [...tagMap.values()].sort(byTotal);
  const topTags = allTags.slice(0, topTagLimit);

  const maxCell = allTags.reduce(
    (max, entry) => Math.max(max, ...entry.counts),
    0
  );

  const busiestIndex = postsPerYear.reduce(
    (best, count, i) => (count > postsPerYear[best] ? i : best),
    0
  );

  // The single most-used tag in each year (ties go to the tag with the
  // higher all-time total, since `allTags` is already sorted that way).
  const topTagPerYear = years.map((year, i) => {
    let best = null;

    allTags.forEach((entry) => {
      if (entry.counts[i] > 0 && (!best || entry.counts[i] > best.count)) {
        best = { tag: entry.tag, count: entry.counts[i] };
      }
    });

    return { year, tag: best ? best.tag : null, count: best ? best.count : 0 };
  });

  return {
    years,
    postsPerYear,
    topTags,
    allTags,
    maxCell,
    undatedPosts: posts.length - charted.length,
    stats: {
      totalPosts: posts.length,
      chartedPosts: charted.length,
      distinctTags: allTags.length,
      firstYear: years[0] ?? null,
      lastYear: years[years.length - 1] ?? null,
      busiestYear: years.length
        ? { year: years[busiestIndex], count: postsPerYear[busiestIndex] }
        : null,
      mostUsedTag: allTags[0]
        ? { tag: allTags[0].tag, count: allTags[0].total }
        : null,
      topTagPerYear,
    },
  };
}

/** Everything the archive page needs, fetched in parallel. */
export async function getArchiveData() {
  const [{ years, posts, totalPosts }, tags] = await Promise.all([
    getArchiveByYear(),
    getArchiveTagCounts(),
  ]);

  // The chart is computed from the very same database rows as the list above
  // it — no second query, and no hardcoded numbers anywhere.
  return { years, tags, totalPosts, tagYear: buildTagYearChart(posts) };
}
