import blogs from "@/lib/blogs";
import React from "react";
import Head from "next/head";
import SingleBlog from "@/singleblog/singleBlog";
import Msg from "@/comment/commentsection";

export default function Blog({ blog, type, error }) {
  if (error) {
    return <div>Error: {error}</div>;
  }

  if (!blog) {
    return <div>Blog not found</div>;
  }

  // Create a description from the blog body (first 160 characters)
  const description = blog.body.substring(0, 160).trim() + (blog.body.length > 160 ? "..." : "");

  // Join the type array into a string for keywords (e.g., "tag1, tag2, tag3")
  const typeString = Array.isArray(type) ? type.join(", ") : type || "blog";

  // Define the canonical URL based on the /a/[blogid] route
  const canonicalUrl = `${process.env.NEXT_PUBLIC_SITE}/a/${blog.blogid}`;

  const displayDate = new Date(blog.date).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  return (
    <>
      <Head>
        <title>{blog.title}</title>
        <meta name="description" content={description} />
        <meta name="robots" content={blog.unlisted ? "noindex, follow" : "index, follow"} />
        <meta name="keywords" content={`${typeString}, ${blog.title}, blog`} />
        <meta property="og:type" content="article" />
        <meta property="og:url" content={canonicalUrl} />
        <meta property="og:title" content={blog.title} />
        <meta property="og:description" content={description} />
        <meta property="og:image" content={`${process.env.NEXT_PUBLIC_SITE}/default-blog-image.jpg`} />
        <link rel="canonical" href={canonicalUrl} />
        {/* Only article bodies can contain rendered math — load KaTeX CSS
            here instead of render-blocking every page via _document. */}
        <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/katex@0.16.4/dist/katex.min.css" />
      </Head>

      <div>
        <SingleBlog
          title={blog.title}
          text={blog.body}
          type={typeString} // Pass type as a string
          blogid={blog.blogid}
          date={displayDate}
          wordcount={blog.word_count}
        />
        <Msg blogid={blog.blogid} blogname={blog.title} />
      </div>
    </>
  );
}

export async function getServerSideProps(context) {
  const { blogid } = context.params;

  // Post HTML only changes on re-import, and likes/views load client-side
  // via API calls — so the page itself is safe to cache at the edge.
  context.res.setHeader(
    "Cache-Control",
    "public, s-maxage=300, stale-while-revalidate=86400"
  );

  try {
    // Blogs live in Redis — see src/lib/blogs.js
    const blogData = await blogs.getBlogById(blogid);

    if (!blogData) {
      return {
        notFound: true,
      };
    }

    // Create a new object that is JSON serializable for the page props
    const blog = {
      blogid: blogData.blogid,
      type: blogData.type,
      title: blogData.title,
      body: blogData.body,
      date: blogData.date, // ISO string from Redis (null when undated)
      word_count: blogData.word_count,
      unlisted: blogData.unlisted,
    };

    return {
      props: {
        blog, // Pass the serializable blog object
        type: blog.type,
        error: null,
      },
    };
  } catch (error) {
    console.error("Error fetching blog data:", error);
    return {
      props: {
        blog: null,
        type: null,
        error: "Failed to fetch blog data",
      },
    };
  }
}
