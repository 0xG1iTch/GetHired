import type { NextConfig } from "next";

// cacheComponents stays off: almost every page is private to the signed-in student.
const nextConfig: NextConfig = {
  turbopack: { rules: { "*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" } } },
};

export default nextConfig;
