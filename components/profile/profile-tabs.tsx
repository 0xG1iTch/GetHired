import Link from "next/link";

/** The same person from two sides: everything the app knows, and what other students can open. */
export const ProfileTabs = ({ at }: { at: "me" | "public" }) => <nav aria-label="Profile" className="tabs mb-6">
  <Link href="/settings/profile" aria-current={at === "me" ? "page" : undefined}>What I see</Link>
  <Link href="/settings/profile/public" aria-current={at === "public" ? "page" : undefined}>What students see</Link>
</nav>;
