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
          max-width: 780px;
          margin: 0 auto;
          padding: 1.5rem 0 4rem;
        }

        .archive-title {
          font-family: "Cormorant Garamond", Georgia, serif;
          font-size: 3.5rem;
          font-weight: 600;
          line-height: 1;
          margin: 0 0 0.5rem;
        }

        .archive-intro {
          font-size: 1rem;
          line-height: 1.6;
          margin: 0 0 2rem;
          opacity: 0.75;
        }

        .archive-section-title {
          font-size: 0.8rem;
          font-weight: 700;
          letter-spacing: 0.08em;
          text-transform: uppercase;
          opacity: 0.65;
          margin: 0 0 0.9rem;
        }

        /* ── Tag index ─────────────────────────────────────────────────── */

        .archive-tags {
          display: flex;
          flex-wrap: wrap;
          gap: 0.5rem;
          margin: 0 0 2.75rem;
          padding: 0;
          list-style: none;
        }

        .archive-tag {
          display: inline-flex;
          align-items: baseline;
          gap: 0.35rem;
          padding: 0.3rem 0.7rem;
          border: 1px solid currentColor;
          border-radius: 999px;
          color: inherit;
          font-size: 0.875rem;
          line-height: 1.4;
          text-decoration: none;
          transition: transform 0.15s ease, opacity 0.15s ease;
        }

        .archive-tag:hover {
          transform: translateY(-1px);
          opacity: 0.75;
          text-decoration: none;
        }

        .archive-tag:focus-visible,
        .archive-year-link:focus-visible,
        .archive-post__title:focus-visible {
          outline: 2px solid currentColor;
          outline-offset: 3px;
        }

        .archive-tag__count,
        .archive-count {
          font-size: 0.75rem;
          font-variant-numeric: tabular-nums;
          opacity: 0.6;
        }

        /* ── Year jump bar ─────────────────────────────────────────────── */

        .archive-years {
          display: flex;
          flex-wrap: wrap;
          gap: 0.35rem 1rem;
          margin: 0 0 2.5rem;
          padding: 0;
          list-style: none;
          font-size: 0.9375rem;
        }

        .archive-year-link {
          color: inherit;
          font-weight: 600;
          text-decoration: none;
          opacity: 0.7;
        }

        .archive-year-link:hover {
          opacity: 1;
          text-decoration: underline;
          text-underline-offset: 3px;
        }

        /* ── Year groups ───────────────────────────────────────────────── */

        .archive-year {
          margin-bottom: 2.75rem;
          scroll-margin-top: 90px;
        }

        .archive-year__heading {
          display: flex;
          align-items: baseline;
          gap: 0.75rem;
          padding-bottom: 0.5rem;
          border-bottom: 1px solid currentColor;
          margin: 0 0 0.35rem;
          font-family: "Cormorant Garamond", Georgia, serif;
          font-size: 2rem;
          font-weight: 600;
          line-height: 1.1;
        }

        .archive-year__count {
          font-family: inherit;
          font-size: 0.8125rem;
          font-weight: 500;
          opacity: 0.55;
          font-variant-numeric: tabular-nums;
        }

        .archive-posts {
          margin: 0;
          padding: 0;
          list-style: none;
        }

        .archive-post {
          display: grid;
          grid-template-columns: 5.5rem minmax(0, 1fr);
          gap: 0.25rem 0.9rem;
          padding: 0.7rem 0;
          border-bottom: 1px solid currentColor;
          border-bottom-color: color-mix(in srgb, currentColor 22%, transparent);
        }

        .archive-post:last-child {
          border-bottom: none;
        }

        .archive-post__date {
          grid-row: 1;
          grid-column: 1;
          font-size: 0.8125rem;
          font-variant-numeric: tabular-nums;
          opacity: 0.6;
          padding-top: 0.15rem;
        }

        .archive-post__main {
          grid-row: 1;
          grid-column: 2;
          min-width: 0;
        }

        .archive-post__title {
          color: inherit;
          font-size: 1.0625rem;
          font-weight: 600;
          line-height: 1.4;
          text-decoration: none;
          overflow-wrap: anywhere;
        }

        .archive-post__title:hover {
          text-decoration: underline;
          text-underline-offset: 3px;
        }

        .archive-post__meta {
          display: flex;
          flex-wrap: wrap;
          align-items: baseline;
          gap: 0.25rem 0.6rem;
          margin-top: 0.15rem;
          font-size: 0.8125rem;
        }

        .archive-post__words {
          opacity: 0.55;
          font-variant-numeric: tabular-nums;
        }

        .archive-post__tags {
          display: flex;
          flex-wrap: wrap;
          gap: 0.15rem 0.6rem;
        }

        .archive-post__tag {
          color: inherit;
          opacity: 0.65;
          text-decoration: none;
        }

        .archive-post__tag:hover {
          opacity: 1;
          text-decoration: underline;
          text-underline-offset: 2px;
        }

        .archive-empty {
          opacity: 0.7;
          padding: 2rem 0;
        }

        @media (max-width: 600px) {
          .archive-title {
            font-size: 2.75rem;
          }

          .archive-post {
            grid-template-columns: minmax(0, 1fr);
            gap: 0.15rem;
          }

          .archive-post__date {
            grid-row: auto;
            grid-column: auto;
            padding-top: 0;
          }

          .archive-post__main {
            grid-row: auto;
            grid-column: auto;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .archive-tag {
            transition: none;
          }

          .archive-tag:hover {
            transform: none;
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
                    <div className="archive-post__main">
                      <Link
                        href={`/a/${post.blogid}`}
                        className="archive-post__title"
                      >
                        {post.title.split("-").join(" ")}
                      </Link>

                      <div className="archive-post__meta">
                        {post.wordCount != null && (
                          <span className="archive-post__words">
                            {post.wordCount}{" "}
                            {post.wordCount === 1 ? "word" : "words"}
                          </span>
                        )}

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
                      </div>
                    </div>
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

export async function getServerSideProps() {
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
