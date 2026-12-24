import Link from "next/link";

export const ReviewTabs = ({ on }: { on: "waiting" | "usage" }) => <nav className="tabs mb-6" aria-label="Review">
  <Link href="/review" aria-current={on === "waiting" ? "page" : undefined}>Waiting for you</Link>
  <Link href="/review/usage" aria-current={on === "usage" ? "page" : undefined}>How students use the app</Link>
</nav>;
