// Switches a reviewer can change without a release (docs/admin-mcp.md). A setting that can't be read never blocks a page.
import type { Viewer } from "@/lib/contracts";
import { requireIdentitySession } from "./identity/session";

export type Settings = { ai: boolean; offerCheck: boolean; demo: boolean; notice: string };
export async function readSettings(viewer: Viewer): Promise<Settings> {
  const { client } = await requireIdentitySession(viewer);
  const { data } = await client.from("settings").select("name,value");
  const value = (name: string) => (data ?? []).find((row) => row.name === name)?.value as string | undefined;
  return { ai: value("ai") !== "off", offerCheck: value("offer-check") !== "off", demo: value("demo") !== "off", notice: value("notice") ?? "" };
}
