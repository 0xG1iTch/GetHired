import Link from "next/link";

/** One look for "nothing here": what happened, why, and what to do. Never a dead end. */
export function Note({ title, children, href, action }: { title: string; children?: React.ReactNode; href?: string; action?: string }) {
  return (
    <div className="note">
      <p className="font-semibold">{title}</p>
      {children && <p className="mt-1 text-muted-foreground">{children}</p>}
      {href && <Link href={href} className="mt-2 inline-flex min-h-11 items-center text-primary underline underline-offset-4">{action}</Link>}
    </div>
  );
}
