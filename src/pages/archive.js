import React from "react";
import Head from "next/head";
import Link from "next/link";
import { getArchiveData } from "@/lib/archive";

/** Every post on the site, grouped by year, with the full tag index. */
export default function Archive({ years, tags, totalPosts }) {
  const canonicalUrl = `${process.env.NEXT_PUBLIC_SITE || "https://jimchen.me"}/archive`;

  // Real years first (newest → oldest), then the site's fallback buckets.
  const orderedYears = [
    ...years.filter((group) => !group.isPlaceholder),
    ...years.filter((group) => group.isPlaceholder),
  ];

  const yearAnchors = orderedYears.map((group) => ({
    ...group,
    // Anchor off the raw year so "Undated" buckets can never collide.
    anchor: `year-${String(group.year).toLowerCase()}`,
  }));

  return (
    <>
      <Head>
        <title>Archive · Jim Chen&apos;s Blog</title>
        <meta
          name="description"
          content={`Every post on Jim Chen's blog (${totalPosts} posts), grouped by year, with a full index of tags.`}
        />
        <meta name="robots" content="index, follow" />
        <link rel="canonical" href={canonicalUrl} />
      </Head>

      <style jsx global>{`
        .archive {
          max-width: 860px;
          margin: 0 auto;
          padding: 0.75rem 0 2rem;
        }

        .archive-title {
          font-family: "Cormorant Garamond", Georgia, serif;
          font-size: 2rem;
          font-weight: 600;
          line-height: 1;
          margin: 0 0 0.3rem;
        }

        .archive-intro {
          font-size: 0.875rem;
          line-height: 1.5;
          margin: 0 0 1rem;
          opacity: 0.6;
        }

        .archive-section-title {
          font-size: 0.68rem;
          font-weight: 700;
          letter-spacing: 0.08em;
          text-transform: uppercase;
          opacity: 0.5;
          margin: 0 0 0.35rem;
        }

        /* ── Tag index ─────────────────────────────────────────────────── */

        .archive-tags {
          display: flex;
          flex-wrap: wrap;
          gap: 0.3rem;
          margin: 0 0 1rem;
          padding: 0;
          list-style: none;
        }

        .archive-tag {
          display: inline-flex;
          align-items: baseline;
          gap: 0.3rem;
          padding: 0.1rem 0.5rem;
          border: 1px solid currentColor;
          border-radius: 999px;
          color: inherit;
          font-size: 0.78rem;
          line-height: 1.4;
          text-decoration: none;
          transition: opacity 0.12s ease;
        }

        .archive-tag:hover {
          opacity: 0.7;
          text-decoration: none;
        }

        .archive-tag:focus-visible,
        .archive-year-link:focus-visible,
        .archive-post__title:focus-visible,
        .archive-post__tag:focus-visible {
          outline: 2px solid currentColor;
          outline-offset: 2px;
        }

        .archive-tag__count,
        .archive-count {
          font-size: 0.7rem;
          font-variant-numeric: tabular-nums;
          opacity: 0.6;
        }

        /* ── Year jump bar ─────────────────────────────────────────────── */

        .archive-years {
          display: flex;
          flex-wrap: wrap;
          gap: 0.25rem 0.85rem;
          margin: 0 0 1rem;
          padding: 0;
          list-style: none;
          font-size: 0.84rem;
        }

        .archive-year-link {
          color: inherit;
          font-weight: 600;
          text-decoration: none;
          opacity: 0.6;
        }

        .archive-year-link:hover {
          opacity: 1;
          text-decoration: underline;
          text-underline-offset: 3px;
        }

        /* ── Year groups ───────────────────────────────────────────────── */

        .archive-year {
          margin-bottom: 1rem;
          scroll-margin-top: 72px;
        }

        .archive-year__heading {
          display: flex;
          align-items: baseline;
          gap: 0.5rem;
          padding-bottom: 0.25rem;
          border-bottom: 1px solid
            color-mix(in srgb, currentColor 14%, transparent);
          margin: 0;
          font-family: "Cormorant Garamond", Georgia, serif;
          font-size: 1.15rem;
          font-weight: 600;
          line-height: 1.1;
        }

        .archive-year__count {
          font-family: inherit;
          font-size: 0.72rem;
          font-weight: 500;
          opacity: 0.5;
          font-variant-numeric: tabular-nums;
        }

        .archive-posts {
          margin: 0;
          padding: 0;
          list-style: none;
        }

        /* ── Compact one-line posts ───────────────────────────────────── */

        .archive-post {
          display: flex;
          align-items: baseline;
          gap: 0.75rem;
          padding: 0.2rem 0.35rem;
          border-bottom: none;
          line-height: 1.45;
          white-space: nowrap;
        }

        .archive-post:hover {
          background: color-mix(in srgb, currentColor 6%, transparent);
          border-radius: 4px;
        }

        .archive-post__date {
          flex: 0 0 6.25rem;
          font-size: 0.74rem;
          font-variant-numeric: tabular-nums;
          opacity: 0.5;
          overflow: hidden;
          text-overflow: ellipsis;
        }

        .archive-post__title {
          flex: 1 1 auto;
          min-width: 0;
          color: inherit;
          font-size: 0.875rem;
          font-weight: 500;
          line-height: 1.45;
          text-decoration: none;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

        .archive-post__title:hover {
          text-decoration: underline;
          text-underline-offset: 2px;
        }

        .archive-post__tags {
          flex: 0 0 auto;
          display: flex;
          align-items: baseline;
          gap: 0.4rem;
          margin-left: auto;
          max-width: 42%;
          overflow: hidden;
          font-size: 0.73rem;
          white-space: nowrap;
        }

        .archive-post__tag {
          color: inherit;
          opacity: 0.5;
          text-decoration: none;
          flex-shrink: 0;
        }

        .archive-post__tag:hover {
          opacity: 0.9;
          text-decoration: underline;
          text-underline-offset: 2px;
        }

        .archive-empty {
          opacity: 0.6;
          padding: 1.25rem 0;
          font-size: 0.9rem;
        }

        @media (max-width: 640px) {
          .archive {
            padding-left: 0.25rem;
            padding-right: 0.25rem;
          }

          .archive-title {
            font-size: 1.6rem;
          }

          .archive-post {
            gap: 0.5rem;
            padding: 0.16rem 0.25rem;
          }

          .archive-post__date {
            flex-basis: 5rem;
            font-size: 0.7rem;
          }

          .archive-post__title {
            font-size: 0.84rem;
          }

          .archive-post__tags {
            max-width: 34%;
            gap: 0.3rem;
            font-size: 0.68rem;
          }
        }

        @media (max-width: 480px) {
          .archive-post__tags {
            display: none;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .archive-tag {
            transition: none;
          }
        }
      `}</style>

      <div className="archive">
        <header>
          <h1 className="archive-title">archive</h1>
          <p className="archive-intro">
            {totalPosts === 1 ? "1 post" : `${totalPosts} posts`} in total, newest
            first, plus every tag used on the blog.
          </p>
        </header>

        {tags.length > 0 && (
          <section aria-labelledby="archive-tags-heading">
            <h2 id="archive-tags-heading" className="archive-section-title">
              Tags ({tags.length})
            </h2>
            <ul className="archive-tags">
              {tags.map(({ tag, count }) => (
                <li key={tag}>
                  <Link
                    href={`/?type=${encodeURIComponent(tag.toLowerCase())}`}
                    className="archive-tag"
                  >
                    #{tag}
                    <span className="archive-tag__count">{count}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        {yearAnchors.length > 0 && (
          <nav aria-label="Jump to year">
            <ul className="archive-years">
              {yearAnchors.map(({ label, anchor, posts }) => (
                <li key={anchor}>
                  <a className="archive-year-link" href={`#${anchor}`}>
                    {label}
                    <span className="archive-count"> ({posts.length})</span>
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        )}

        {yearAnchors.length === 0 ? (
          <p className="archive-empty">No posts yet.</p>
        ) : (
          yearAnchors.map(({ label, anchor, posts }) => (
            <section key={anchor} id={anchor} className="archive-year">
              <h2 className="archive-year__heading">
                {label}
                <span className="archive-year__count">
                  {posts.length === 1 ? "1 post" : `${posts.length} posts`}
                </span>
              </h2>

              <ul className="archive-posts">
                {posts.map((post) => (
                  <li key={post.blogid} className="archive-post">
                    <span className="archive-post__date">{post.displayDate}</span>
                    <Link
                      href={`/a/${post.blogid}`}
                      className="archive-post__title"
                    >
                      {post.title.split("-").join(" ")}
                    </Link>
                    {post.tags.length > 0 && (
                      <span className="archive-post__tags">
                        {post.tags.map((tag) => (
                          <Link
                            key={tag}
                            href={`/?type=${encodeURIComponent(tag.toLowerCase())}`}
                            className="archive-post__tag"
                          >
                            #{tag}
                          </Link>
                        ))}
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          ))
        )}
      </div>
    </>
  );
}

export async function getServerSideProps({ res }) {
  // Same for every visitor; only changes when posts are imported.
  res.setHeader(
    "Cache-Control",
    "public, s-maxage=300, stale-while-revalidate=86400"
  );
  try {
    const { years, tags, totalPosts } = await getArchiveData();

    return {
      props: { years, tags, totalPosts },
    };
  } catch (error) {
    console.error("Error building archive page:", error);

    return {
      props: { years: [], tags: [], totalPosts: 0 },
    };
  }
}
