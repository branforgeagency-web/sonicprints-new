import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  // Dev only: lets the site hydrate when opened via the LAN IP instead of localhost.
  allowedDevOrigins: ["192.168.1.24"],
  experimental: {
    agentFeedback: true,
  },
  cacheComponents: true,
  async redirects() {
    return [
      { source: "/kits", destination: "/services", permanent: true },
      { source: "/catalogue", destination: "/services", permanent: true },
    ];
  },
  async headers() {
    return [
      {
        source: "/videos/:path*",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=31536000, immutable",
          },
        ],
      },
    ];
  },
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
