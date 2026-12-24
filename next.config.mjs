/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Serve the standalone Russian radio page at /radio.
  async rewrites() {
    return [{ source: "/radio", destination: "/radio/index.html" }];
  },
  // This site uses native img elements, not next/image. Avoid tracing the
  // unused native image optimizer binaries in every serverless function.
  outputFileTracingExcludes: {
    "next-server": [
      "**/node_modules/@img/**",
      "**/node_modules/sharp/**",
    ],
    "*": [
      "**/node_modules/@img/**",
      "**/node_modules/sharp/**",
    ],
  },
};

export default nextConfig;
