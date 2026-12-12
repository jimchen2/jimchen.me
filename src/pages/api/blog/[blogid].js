import blogs from "@/lib/blogs";

export default async function handler(req, res) {
  if (req.method === "GET") {
    const { blogid } = req.query;

    try {
      const blog = await blogs.getBlogById(blogid);

      if (!blog) {
        return res.status(404).json({ message: "Blog not found" });
      }

      // Keep the old `{ rows: [...] }` shape so existing consumers of this
      // endpoint keep working.
      res.json({ rows: [blog] });
    } catch (err) {
      res.status(500).json({ message: "Error fetching blog", error: err.message });
    }
  } else {
    res.setHeader("Allow", ["GET"]);
    res.status(405).end(`Method ${req.method} Not Allowed`);
  }
}
