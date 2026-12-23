import Image from "next/image";

/** The company's own logo, or its initials when we have none. Decorative: the name is always next to it. */
export function CompanyLogo({ name, logo }: { name: string; logo?: string | null }) {
  const box = "flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-md border bg-white";
  return logo
    ? <span className={box}><Image src={logo} alt="" width={40} height={40} unoptimized className="size-10 object-contain" /></span>
    : <span aria-hidden className={`${box} text-sm font-semibold text-neutral-700`}>{name.split(/[^\p{L}\p{N}]+/u).filter(Boolean).slice(0, 2).map((word) => word[0].toUpperCase()).join("")}</span>;
}
