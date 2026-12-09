import React from "react";
import Head from "next/head";
import Link from "next/link";
import { getArchiveData } from "@/lib/archive";

/** Every post on the site, grouped by year, with the full tag index. */
export default function Archive({ years, tags, totalPosts, tagYear }) {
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

  // The tags-by-year chart is computed server-side from the live database
  // rows (see getArchiveData → buildTagYearChart); it is never hardcoded.
  const hasChart = Boolean(tagYear && tagYear.years && tagYear.years.length > 0);
  const maxPostsPerYear = hasChart ? Math.max(...tagYear.postsPerYear) : 1;

  // One heatmap table: rows are tags, columns are years, each cell is the
  // number of posts with that tag in that year. Reused for the top-tags
  // table and the expandable all-tags table.
  const renderMatrix = (rows) => (
    <div className="archive-chart__scroll">
      <table className="archive-chart__table">
        <thead>
          <tr>
            <th scope="col" className="archive-chart__tag-head">
              tag
            </th>
            {tagYear.years.map((year) => (
              <th scope="col" key={year}>
                {year}
              </th>
            ))}
            <th scope="col">total</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(({ tag, total, counts }) => (
            <tr key={tag}>
              <th scope="row" className="archive-chart__tag-head">
                <Link
                  href={`/?type=${encodeURIComponent(tag.toLowerCase())}`}
                  className="archive-chart__tag-link"
                >
                  #{tag}
                </Link>
              </th>
              {counts.map((count, i) => (
                <td
                  key={tagYear.years[i]}
                  className="archive-chart__cell"
                  style={
                    count > 0 && tagYear.maxCell > 0
                      ? {
                          backgroundColor: `color-mix(in srgb, currentColor ${Math.round(
                            Math.sqrt(count / tagYear.maxCell) * 38
                          )}%, transparent)`,
                        }
                      : undefined
                  }
                >
                  {count > 0 ? count : "·"}
                </td>
              ))}
              <td className="archive-chart__total">{total}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <th scope="row" className="archive-chart__tag-head">
              posts
            </th>
            {tagYear.postsPerYear.map((count, i) => (
              <td key={tagYear.years[i]} className="archive-chart__total">
                {count}
              </td>
            ))}
            <td className="archive-chart__total">
              {tagYear.stats.chartedPosts}
            </td>
          </tr>
        </tfoot>
      </table>
    </div>
  );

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

        /* ── Tags-by-year chart ──────────────────────────────────────── */

        .archive-chart {
          margin-top: 1.5rem;
        }

        .archive-chart__stats {
          display: flex;
          flex-wrap: wrap;
          gap: 0.5rem 1.5rem;
          margin: 0 0 0.5rem;
          padding: 0.6rem 0.75rem;
          border: 1px solid
            color-mix(in srgb, currentColor 14%, transparent);
          border-radius: 8px;
        }

        .archive-chart__stat {
          display: flex;
          flex-direction: column;
          gap: 0.05rem;
        }

        .archive-chart__stat dt {
          font-size: 0.66rem;
          font-weight: 700;
          letter-spacing: 0.08em;
          text-transform: uppercase;
          opacity: 0.5;
        }

        .archive-chart__stat dd {
          margin: 0;
          font-size: 0.95rem;
          font-weight: 600;
          font-variant-numeric: tabular-nums;
        }

        .archive-chart__subheading {
          font-size: 0.68rem;
          font-weight: 700;
          letter-spacing: 0.08em;
          text-transform: uppercase;
          opacity: 0.5;
          margin: 1rem 0 0.4rem;
        }

        .archive-chart__note,
        .archive-chart__caption {
          font-size: 0.78rem;
          line-height: 1.5;
          opacity: 0.6;
          margin: 0 0 0.5rem;
        }

        .archive-chart__caption {
          margin-top: 0.6rem;
        }

        /* Posts-per-year bars (pure CSS, no chart library needed). */

        .archive-chart__bars {
          display: flex;
          align-items: stretch;
          gap: 0.5rem;
          height: 8.5rem;
          padding: 0.5rem 0.25rem 0;
          border-bottom: 1px solid
            color-mix(in srgb, currentColor 14%, transparent);
          overflow-x: auto;
        }

        .archive-chart__bar-col {
          flex: 1 1 0;
          min-width: 2.4rem;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 0.2rem;
        }

        .archive-chart__bar-count {
          font-size: 0.72rem;
          font-weight: 600;
          font-variant-numeric: tabular-nums;
        }

        .archive-chart__bar-track {
          flex: 1;
          width: 100%;
          display: flex;
          align-items: flex-end;
          justify-content: center;
        }

        .archive-chart__bar {
          width: min(2rem, 70%);
          background: color-mix(in srgb, currentColor 55%, transparent);
          border-radius: 3px 3px 0 0;
        }

        .archive-chart__bar-year {
          font-size: 0.72rem;
          font-variant-numeric: tabular-nums;
          opacity: 0.6;
          padding-bottom: 0.15rem;
        }

        /* Heatmap table. */

        .archive-chart__scroll {
          overflow-x: auto;
          border: 1px solid
            color-mix(in srgb, currentColor 14%, transparent);
          border-radius: 8px;
        }

        .archive-chart__table {
          width: 100%;
          border-collapse: collapse;
          font-size: 0.78rem;
          font-variant-numeric: tabular-nums;
        }

        .archive-chart__table th,
        .archive-chart__table td {
          padding: 0.28rem 0.45rem;
          text-align: center;
          white-space: nowrap;
        }

        .archive-chart__table thead th {
          font-size: 0.7rem;
          font-weight: 700;
          opacity: 0.6;
          border-bottom: 1px solid
            color-mix(in srgb, currentColor 14%, transparent);
        }

        .archive-chart__table tbody tr {
          border-bottom: 1px solid
            color-mix(in srgb, currentColor 7%, transparent);
        }

        .archive-chart__table tfoot th,
        .archive-chart__table tfoot td {
          border-top: 1px solid
            color-mix(in srgb, currentColor 14%, transparent);
          font-weight: 700;
        }

        .archive-chart__tag-head {
          text-align: left !important;
          font-weight: 500;
        }

        .archive-chart__tag-link {
          color: inherit;
          text-decoration: none;
        }

        .archive-chart__tag-link:hover {
          text-decoration: underline;
          text-underline-offset: 2px;
        }

        .archive-chart__tag-link:focus-visible,
        .archive-chart__details summary:focus-visible {
          outline: 2px solid currentColor;
          outline-offset: 2px;
        }

        .archive-chart__cell {
          opacity: 0.85;
        }

        .archive-chart__total {
          font-weight: 600;
        }

        .archive-chart__details {
          margin-top: 0.6rem;
          font-size: 0.82rem;
        }

        .archive-chart__details summary {
          cursor: pointer;
          opacity: 0.7;
          padding: 0.2rem 0;
        }

        .archive-chart__details summary:hover {
          opacity: 1;
        }

        .archive-chart__details .archive-chart__scroll {
          margin-top: 0.4rem;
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
              {hasChart && (
                <li>
                  <a className="archive-year-link" href="#tags-by-year">
                    tags by year
                  </a>
                </li>
              )}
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

        {hasChart && (
          <section
            id="tags-by-year"
            className="archive-chart"
            aria-labelledby="archive-chart-heading"
          >
            <h2 id="archive-chart-heading" className="archive-section-title">
              Tags by year
            </h2>

            <dl className="archive-chart__stats">
              <div className="archive-chart__stat">
                <dt>posts</dt>
                <dd>{tagYear.stats.totalPosts}</dd>
              </div>
              <div className="archive-chart__stat">
                <dt>years</dt>
                <dd>
                  {tagYear.stats.firstYear === tagYear.stats.lastYear
                    ? tagYear.stats.firstYear
                    : `${tagYear.stats.firstYear}–${tagYear.stats.lastYear}`}
                </dd>
              </div>
              {tagYear.stats.busiestYear && (
                <div className="archive-chart__stat">
                  <dt>busiest year</dt>
                  <dd>
                    {tagYear.stats.busiestYear.year} ·{" "}
                    {tagYear.stats.busiestYear.count} posts
                  </dd>
                </div>
              )}
              {tagYear.stats.mostUsedTag && (
                <div className="archive-chart__stat">
                  <dt>most-used tag</dt>
                  <dd>
                    #{tagYear.stats.mostUsedTag.tag} ·{" "}
                    {tagYear.stats.mostUsedTag.count} posts
                  </dd>
                </div>
              )}
            </dl>

            <h3 className="archive-chart__subheading">Posts per year</h3>
            <div
              className="archive-chart__bars"
              role="img"
              aria-label={`Posts per year: ${tagYear.years
                .map((year, i) => `${year}: ${tagYear.postsPerYear[i]}`)
                .join(", ")}`}
            >
              {tagYear.years.map((year, i) => {
                const count = tagYear.postsPerYear[i];
                const height = Math.max(
                  4,
                  Math.round((count / maxPostsPerYear) * 100)
                );

                return (
                  <div className="archive-chart__bar-col" key={year}>
                    <span className="archive-chart__bar-count">{count}</span>
                    <div className="archive-chart__bar-track">
                      <div
                        className="archive-chart__bar"
                        style={{ height: `${height}%` }}
                      />
                    </div>
                    <span className="archive-chart__bar-year">{year}</span>
                  </div>
                );
              })}
            </div>

            <h3 className="archive-chart__subheading">Top tags per year</h3>
            <p className="archive-chart__note">
              Each cell is the number of posts with that tag in that year —
              darker means more.
            </p>
            {renderMatrix(tagYear.topTags)}

            {tagYear.allTags.length > tagYear.topTags.length && (
              <details className="archive-chart__details">
                <summary>All {tagYear.allTags.length} tags</summary>
                {renderMatrix(tagYear.allTags)}
              </details>
            )}

            <p className="archive-chart__caption">
              Computed live from the database on every visit —{" "}
              {tagYear.stats.chartedPosts} of {tagYear.stats.totalPosts} posts
              have a real publication year
              {tagYear.undatedPosts > 0
                ? `; ${tagYear.undatedPosts} undated post${
                    tagYear.undatedPosts === 1 ? "" : "s"
                  } excluded`
                : ""}
              .
            </p>
          </section>
        )}
      </div>
    </>
  );
}

export async function getServerSideProps() {
  try {
    const { years, tags, totalPosts, tagYear } = await getArchiveData();

    return {
      props: { years, tags, totalPosts, tagYear },
    };
  } catch (error) {
    console.error("Error building archive page:", error);

    return {
      props: { years: [], tags: [], totalPosts: 0, tagYear: null },
    };
  }
}
