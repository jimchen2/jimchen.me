import blogs from "@/lib/blogs";

/**
 * Fetches all blog data needed for sitemap generation
 */
export default async function handler(req, res) {
  if (req.method !== "GET") {
    res.setHeader("Allow", ["GET"]);
    return res.status(405).end(`Method ${req.method} Not Allowed`);
  }

  try {
    // Fetch all blogs with relevant sitemap data (Redis — see src/lib/blogs.js)
    const blogRows = await blogs.getSitemapBlogs();

    res.status(200).json({
      blogs: blogRows,
    });
  } catch (err) {
    console.error("Error fetching sitemap data:", err);
    res.status(500).json({
      message: "Error fetching sitemap data",
      error: err.message,
    });
  }
}
