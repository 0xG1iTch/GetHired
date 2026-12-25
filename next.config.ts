import type { NextConfig } from "next";

// cacheComponents stays off: almost every page is private to the signed-in student.
const nextConfig: NextConfig = {
  devIndicators: false,
  // Preserve bookmarks, including repository imports, role details and story links.
  redirects: async () => [
    { source: "/me", destination: "/settings/profile", permanent: false },
    { source: "/profile/:path*", destination: "/settings/projects/:path*", permanent: false },
    { source: "/paths/:path*", destination: "/roadmap/:path*", permanent: false },
    { source: "/settings/career/:roleId", destination: "/roadmap/:roleId", permanent: false },
    { source: "/opportunities/map", destination: "/market#map", permanent: false },
    { source: "/plan", destination: "/roadmap#next", permanent: false },
    { source: "/settings/experiences/:id/story", destination: "/stories/:id", permanent: false },
    { source: "/experiences/:id/story", destination: "/stories/:id", permanent: false },
    { source: "/experiences/:path*", destination: "/settings/experiences/:path*", permanent: false },
  ],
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
