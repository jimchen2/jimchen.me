// pages/api/rss.js
import RSS from "rss";
import blogs from "../../lib/blogs";

export default async function handler(req, res) {
  try {
    const feed = new RSS({
      title: "Jim Chen's Blog",
      description: "Daily Journals and Tech Notes",
      feed_url: "https://jimchen.me/api/rss",
      site_url: "https://jimchen.me",
      language: "en",
      pubDate: new Date(),
      image_url: "https://jimchen.me/site-icon.png",
    });

    // Get the 15 most recent blogs (by date), with bodies (Redis — see src/lib/blogs.js)
    const recentBlogs = await blogs.getRecentBlogs(15);

    recentBlogs.forEach((blog) => {
      feed.item({
        title: blog.title,
        description: blog.body,
        url: `https://jimchen.me/${blog.language}/${blog.type}/${blog.title}`,
        categories: [blog.type],
        date: new Date(blog.date),
        language: blog.language,
      });
    });

    res.setHeader("Content-Type", "application/xml");
    res.status(200).send(feed.xml());
  } catch (error) {
    console.error("RSS feed generation error:", error);
    res.status(500).json({
      message: "Error generating RSS feed",
      error: error.message,
    });
  }
}
