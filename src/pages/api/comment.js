import blogs from "@/lib/blogs";
import interactions from "@/lib/interactions";

const formatComment = (comment) => {
  const date = new Date(comment.date);
  return {
    ...comment,
    date: Number.isNaN(date.getTime())
      ? ""
      : date.toLocaleString("en-US", {
          month: "short",
          day: "2-digit",
          year: "numeric",
        }),
  };
};

export default async function handler(req, res) {
  try {
    if (req.method === "GET") {
      const { blogid, limit } = req.query;
      const comments = await interactions.getComments({ blogid, limit });
      return res.status(200).json(comments.map(formatComment));
    }

    if (req.method === "POST") {
      const { user, text, blog, uuid, parentid } = req.body || {};
      if (!blog || !uuid || !text) {
        return res.status(400).json({ error: "Missing required fields" });
      }
      if (!(await blogs.blogExists(blog))) {
        return res.status(400).json({ error: "Invalid blog ID" });
      }
      if (!/^[0-9a-f]{32}$/i.test(uuid)) {
        return res.status(400).json({ error: "Invalid UUID format" });
      }
      if (typeof text !== "string" || text.length > 5000) {
        return res.status(400).json({ error: "Comment text too long" });
      }

      const result = await interactions.addComment({
        uuid,
        user: typeof user === "string" ? user : "anonymous",
        text,
        blog,
        parentid: parentid || null,
      });
      if (result.error === "duplicate") {
        return res.status(400).json({ error: "Duplicate UUID detected" });
      }
      if (result.error === "parent") {
        return res.status(400).json({ error: "Invalid parent comment ID" });
      }
      return res.status(201).json(result);
    }

    res.setHeader("Allow", ["GET", "POST"]);
    return res.status(405).json({ message: `Method ${req.method} Not Allowed` });
  } catch (err) {
    console.error("Error handling comments:", err);
    return res.status(500).json({ error: "Error handling comments" });
  }
}
