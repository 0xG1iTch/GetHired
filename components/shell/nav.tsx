"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "cn";
import { SheetClose } from "@/components/ui/sheet";

const sections = [
  { href: "/opportunities", label: "Opportunities" },
  { href: "/paths", label: "Career paths" },
  { href: "/companies", label: "Companies" },
  { href: "/profile", label: "My profile" },
  { href: "/experiences", label: "My experiences" },
] as const;
const connections = { href: "/connections", label: "Connections" } as const;

function useCurrent() {
  const path = usePathname();
  return (href: string) => (path === href || path.startsWith(`${href}/`) ? "page" : undefined);
}

const bandLink =
  "flex h-14 items-center border-b-4 border-transparent px-3 hover:border-band-foreground/50 aria-[current=page]:border-saffron aria-[current=page]:font-semibold";

export function BandNav() {
  const current = useCurrent();
  return (
    <nav aria-label="Sections" className="hidden flex-1 lg:flex">
      {[...sections, connections].map(({ href, label }) => (
        <Link key={href} href={href} aria-current={current(href)} className={cn(bandLink, href === connections.href && "ml-auto")}>
          {label}
        </Link>
      ))}
    </nav>
  );
}

export function MenuNav() {
  const current = useCurrent();
  return (
    <nav aria-label="Sections" className="flex flex-col">
      {[...sections, connections].map(({ href, label }) => (
        <SheetClose key={href} asChild>
          <Link
            href={href}
            aria-current={current(href)}
            className={cn(
              "flex min-h-12 items-center border-l-4 border-transparent px-4 text-base hover:bg-muted aria-[current=page]:border-saffron aria-[current=page]:font-semibold",
              href === connections.href && "mt-4",
            )}
          >
            {label}
          </Link>
        </SheetClose>
      ))}
    </nav>
  );
}
