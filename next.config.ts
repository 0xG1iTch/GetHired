import type { NextConfig } from "next";

// cacheComponents stays off: almost every page is private to the signed-in student.
const nextConfig: NextConfig = {
  output: "standalone", // small self-contained server for the Docker image; Vercel ignores it
  turbopack: { rules: { "*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" } } },
};

export default nextConfig;
