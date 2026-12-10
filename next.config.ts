import type { NextConfig } from "next";
import path from "path";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  async headers() {
    return [
      {
        source: "/trace-lostfound-source.zip",
        headers: [
          { key: "Content-Disposition", value: 'attachment; filename="trace-lostfound-source.zip"' },
          { key: "Content-Type", value: "application/zip" },
        ],
      },
    ];
  },
  webpack: (config) => {
    config.resolve.alias = {
      ...(config.resolve.alias || {}),
      "@": path.resolve(process.cwd()),
    };
    return config;
  },
};

export default nextConfig;
