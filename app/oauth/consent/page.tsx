import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Brand } from "@/components/landing/brand";
import { Button } from "@/components/ui/button";
import { CONSENT_ID } from "@/lib/consent";
import { identity } from "@/services/identity";
import { getSessionClient } from "@/services/identity/client";
import { decideConsentAction } from "./actions";

export const metadata: Metadata = { title: "Connect an assistant" };
export const dynamic = "force-dynamic";

// Supabase sends a reviewer here when Claude, ChatGPT or another assistant asks to use the admin MCP.
export default async function ConsentPage({ searchParams }: { searchParams: Promise<{ authorization_id?: string | string[]; failed?: string }> }) {
  const { authorization_id: id, failed } = await searchParams;
  const page = (title: string, children: React.ReactNode) => <main className="mx-auto grid w-full max-w-xl gap-6 px-5 py-12"><Link href="/"><Brand /></Link><h1 className="text-3xl font-semibold">{title}</h1>{children}</main>;
  if (typeof id !== "string" || !CONSENT_ID.test(id)) return page(failed ? "It didn't work" : "Nothing to connect", <p>{failed ? "The request may be too old. " : ""}Start again from your assistant&apos;s settings.</p>);
  const viewer = await identity.getViewer();
  if (!viewer) redirect(`/oauth/start?authorization_id=${id}`);
  const { data, error } = await (await getSessionClient()).auth.oauth.getAuthorizationDetails(id);
  if (error || !data) return page("This request ended", <p>It may be too old, or already answered. Start again from your assistant&apos;s settings.</p>);
  if (!("authorization_id" in data)) redirect(data.redirect_url); // allowed before
  const back = URL.canParse(data.redirect_uri) ? new URL(data.redirect_uri).host : "an unknown address";
  const button = (value: "allow" | "deny", label: string) => <Button type="submit" name="decision" value={value} variant={value === "allow" ? "default" : "outline"} className="h-11 px-5">{label}</Button>;
  return page(viewer.isReviewer ? `Let ${data.client.name || "this assistant"} manage GetHired?` : "Only reviewers can connect an assistant", <>
    {viewer.isReviewer ? <>
      <p>It could read what waits for review, and add, change or close offers, events and companies <strong>in your name</strong>. Every change is logged, and most can be undone.</p>
      <p>The answer goes to <strong className="break-all">{back}</strong>. Allow it only if you started this from your own Claude or ChatGPT account.</p></>
      : <p>Your account is a student account, so there is nothing an assistant could manage with it.</p>}
    <form action={decideConsentAction} className="flex flex-wrap gap-3"><input type="hidden" name="authorization_id" value={id} />{viewer.isReviewer && button("allow", "Allow")}{button("deny", viewer.isReviewer ? "Don't allow" : "Go back")}</form>
  </>);
}
