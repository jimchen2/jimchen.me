import React from "react";
import { useRouter } from "next/router";
import BlogPreviewPage from "@/blogpreview/BlogPreviewPage";
import { getBlogPreviewsPayload } from "@/pages/api/blog/preview";

export async function getServerSideProps(context) {
  const { page = "1", type, sort, searchterm } = context.query;
  const pageNumber = parseInt(page) || 1;

  // MODIFIED: Removed the "tech" fallback. Now effectiveType is exactly what comes from the URL.
  let effectiveType = type || null;

  // Listings are the same for every visitor and only change when posts are
  // imported, so let the CDN serve repeats instead of re-running SSR
  // (and re-reading the whole catalog from Redis) on every hit.
  context.res.setHeader(
    "Cache-Control",
    "public, s-maxage=60, stale-while-revalidate=600"
  );

  try {
    const start = (pageNumber - 1) * 10;

    // Call the data layer in-process. This used to be an axios GET back
    // into this site's own /api/blog/preview route — a full HTTP round
    // trip (DNS/TLS plus a second serverless invocation) before any data
    // was even read.
    const payload = await getBlogPreviewsPayload(
      start,
      10,
      effectiveType,
      sort || "date_latest",
      searchterm || null
    );

    const data = payload.data || [];
    const pagination = payload.pagination || {};
    const postTypeArray = payload.filters?.types || [];

    if (pageNumber > 1 && pageNumber > pagination.totalPages) {
      let redirectUrl = "/";
      const queryParams = new URLSearchParams();

      // Conditionally append query parameters
      if (effectiveType) queryParams.set("type", effectiveType);
      if (sort) queryParams.set("sort", sort);
      if (searchterm) queryParams.set("searchterm", searchterm);
      if (pagination.totalPages > 1) queryParams.set("page", pagination.totalPages);

      return {
        redirect: {
          destination: `${redirectUrl}?${queryParams.toString()}`,
          permanent: false,
        },
      };
    }

    return {
      props: {
        data,
        pagination: { ...pagination, currentPage: pageNumber },
        type: effectiveType, // Already strictly defined or null
        postTypeArray,
        sort: sort || null,
        searchterm: searchterm || null,
      },
    };
  } catch (err) {
    console.error("Error in getServerSideProps:", err);
    return {
      props: {
        data: [],
        pagination: {},
        type: effectiveType,
        postTypeArray: [],
        sort: sort || null,
        searchterm: searchterm || null,
        error: "Failed to fetch data.",
      },
    };
  }
}

function BlogPage({ data, pagination, type, postTypeArray, sort, searchterm }) {
  const router = useRouter();

  if (router.isFallback) {
    return <div>Loading...</div>;
  }

  return (
    <BlogPreviewPage
      currentType={type}
      data={data}
      pagination={pagination}
      postTypeArray={postTypeArray}
      currentSort={sort}
      searchTerm={searchterm}
    />
  );
}

export default BlogPage;
