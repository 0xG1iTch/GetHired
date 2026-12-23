import type { NextConfig } from "next";

// cacheComponents stays off: almost every page is private to the signed-in student.
const nextConfig: NextConfig = {
  devIndicators: false,
  output: "standalone", // small self-contained server for the Docker image; Vercel ignores it
  turbopack: { rules: { "*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" } } },
  // Nobody can load the app inside their own page and trick a student into a click.
  headers: () => [{ source: "/:path*", headers: [
    { key: "X-Frame-Options", value: "DENY" },
    { key: "X-Content-Type-Options", value: "nosniff" },
    { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  ] }],
};

export default nextConfig;
