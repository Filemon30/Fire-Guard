import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  redirects() {
    return ["/fire-responder/sign-in", "/establishment-owner/sign-in"].map(
      (source) => ({ source, destination: "/sign-in", permanent: false }),
    );
  },
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
