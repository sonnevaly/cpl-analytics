import type { NextConfig } from "next";

const nextConfig: NextConfig = {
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
  images: {
    // Only club logos from the CPL's own CDN may go through our image optimizer.
    // An open pattern would let anyone use our server to fetch arbitrary images.
    remotePatterns: [
      {
        protocol: "https",
        hostname: "cpl.sgp1.cdn.digitaloceanspaces.com",
        pathname: "/logo/club/**",
        search: "",
      },
    ],
  },
};

export default nextConfig;
