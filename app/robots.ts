import type { MetadataRoute } from "next";
import { getServerEnv } from "@/lib/env";

export const dynamic = "force-dynamic"; // reads the site's own address when asked, not at build time
// Every other page needs an account, so a search engine would only find the sign-in page there.
export default function robots(): MetadataRoute.Robots {
  const site = getServerEnv().APP_URL;
  return { rules: { userAgent: "*", allow: ["/$", "/privacy", "/_next/"], disallow: "/" }, sitemap: site && new URL("/sitemap.xml", site).href };
}
