import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["@clerk/shared", "@clerk/backend"],
  images: {
    remotePatterns: [
            { protocol: "http", hostname: "localhost", port: "4566", pathname: "/**" },
      {
        protocol: "https",
        hostname: "images.pexels.com",
      },
    ],
  },
};

export default nextConfig;
