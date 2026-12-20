import blogs from "@/lib/blogs";

/**
 * Creates a relevant text snippet from a blog body based on a search term.
 */
function getRelevantSnippet(body, searchterm, isTitleMatch) {
  if (!body) return ""; // Handle case where body is null or undefined
  if (isTitleMatch) {
    // If title matches, just show the beginning of the body
    return body.length > 150 ? body.substring(0, 150) + "..." : body;
  } else {
    // If body matches, find the term and create a snippet around it
    const index = body.toLowerCase().indexOf(searchterm.toLowerCase());
    if (index === -1) {
      // Fallback if the term isn't found (shouldn't happen with correct query)
      return body.length > 150 ? body.substring(0, 150) + "..." : body;
    }
    const start = Math.max(index - 75, 0);
    const end = Math.min(start + 150, body.length);
    const prefix = start > 0 ? "..." : "";
    const suffix = end < body.length ? "..." : "";
    return prefix + body.substring(start, end) + suffix;
  }
}

/**
 * Fetches a list of blog previews from Redis with filtering, sorting, and
 * searching. (Blogs live in Redis — see src/lib/blogs.js.)
 */
export async function fetchBlogPreviews(
  start,
  count,
  type = null,
  sort = "date_latest",
  searchterm = null
) {
  try {
    return await blogs.fetchBlogPreviews(
      start,
      count,
      type,
      sort,
      searchterm
    );
  } catch (error) {
    console.error("Error fetching blog previews:", error);
    throw error;
  }
}

/**
 * Formats a raw blog row for the frontend, creating a snippet if searching.
 */
export async function processAndSnippetBlog(blog, searchterm = null) {
  const dateObj = new Date(blog.date);
  const formattedDate = dateObj.toLocaleDateString("en-US", {
    month: "short",
    day: "2-digit",
    year: "numeric",
  });

  const processedBlog = {
    ...blog,
    date: formattedDate,
  };

  // If a search was performed, generate a custom preview snippet.
  if (searchterm) {
    const isTitleMatch = blog.title
      .toLowerCase()
      .replace(/-/g, " ") // Also replace hyphens here for a consistent match check
      .includes(searchterm.toLowerCase());

    processedBlog.preview_text = getRelevantSnippet(
      blog.body,
      searchterm,
      isTitleMatch
    );
    delete processedBlog.body; // Remove full body to reduce API payload size
  }

  return processedBlog;
}

/**
 * Calculates total blogs and pages, respecting any active filters or search terms.
 */
export async function calculatePaginationInfo(
  count = 10,
  type = null,
  searchterm = null
) {
  try {
    return await blogs.calculatePaginationInfo(count, type, searchterm);
  } catch (error) {
    console.error("Error calculating pagination:", error);
    throw error;
  }
}

/**
 * Fetches all unique blog types and their respective post counts.
 */
export async function getBlogTypesWithCounts() {
  try {
    return await blogs.getBlogTypesWithCounts();
  } catch (error) {
    console.error("Error getting blog types:", error);
    throw error;
  }
}

const validSorts = ["date_oldest", "date_latest", "most_words", "least_words"];

// Blog content only changes when posts are (re)imported, so a short
// in-process cache turns repeat hits for the same listing into a Redis-free
// lookup. 30 s (plus the CDN's stale-while-revalidate below) bounds how
// long a newly imported post can take to show up.
const PAYLOAD_CACHE_TTL_MS = 30_000;
const PAYLOAD_CACHE_MAX = 50;
const payloadCache = new Map();

/**
 * Builds the full preview payload ({ data, pagination, filters }) in one
 * data-layer pass — see blogs.getBlogPreviewPage. Shared by the API route
 * below and by the index page's getServerSideProps, which calls this
 * directly instead of making an HTTP request back into this API.
 */
export async function getBlogPreviewsPayload(
  start,
  count,
  type = null,
  sort = "date_latest",
  searchterm = null
) {
  const cacheKey = JSON.stringify([start, count, type, sort, searchterm]);
  const cached = payloadCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.payload;
  }

  const { posts, totalBlogs, totalPages, types } =
    await blogs.getBlogPreviewPage(start, count, type, sort, searchterm);

  // Process the raw blog data to format dates and create snippets
  const blogPreviews = await Promise.all(
    posts.map((blog) => processAndSnippetBlog(blog, searchterm))
  );

  const payload = {
    data: blogPreviews,
    pagination: {
      totalPages,
      currentPage: Math.floor(start / count) + 1,
      pageSize: count,
      totalItems: totalBlogs,
      // Echo back the params for frontend state management
      type,
      sort,
      searchterm,
    },
    filters: {
      types,
      sortOptions: validSorts,
    },
  };

  if (payloadCache.size >= PAYLOAD_CACHE_MAX) {
    // Map iterates in insertion order — drop the oldest entry.
    payloadCache.delete(payloadCache.keys().next().value);
  }
  payloadCache.set(cacheKey, {
    payload,
    expiresAt: Date.now() + PAYLOAD_CACHE_TTL_MS,
  });

  return payload;
}

export default async function handler(req, res) {
  if (req.method !== "GET") {
    res.setHeader("Allow", ["GET"]);
    return res.status(405).end(`Method ${req.method} Not Allowed`);
  }

  try {
    // Parse and validate query parameters
    const start = parseInt(req.query.start) || 0;
    const count = parseInt(req.query.count) || 10;
    const type = req.query.type || null;
    const sort = req.query.sort || "date_latest";
    const searchterm = req.query.searchterm || null;

    if (sort && !validSorts.includes(sort)) {
      return res.status(400).json({ message: "Invalid sort parameter" });
    }

    const payload = await getBlogPreviewsPayload(
      start,
      count,
      type,
      sort,
      searchterm
    );

    // Listings have no per-user data, so let shared caches serve repeats.
    res.setHeader(
      "Cache-Control",
      "public, s-maxage=60, stale-while-revalidate=300"
    );
    res.status(200).json(payload);
  } catch (err) {
    console.error("Error in blog API handler:", err);
    res
      .status(500)
      .json({ message: "Error fetching blog data", error: err.message });
  }
}
