import type { MetadataRoute } from "next";
import { getServerEnv } from "@/lib/env";

export const dynamic = "force-dynamic";
export default function sitemap(): MetadataRoute.Sitemap {
  const site = getServerEnv().APP_URL;
  return site ? ["/", "/privacy"].map((path) => ({ url: new URL(path, site).href })) : [];
}
