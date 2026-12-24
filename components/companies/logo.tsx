import Image from "next/image";
import { Identicon } from "@/components/ui/identicon";

/** Their own logo, or a pattern made from the name when we have none. Decorative: the name is always next to it. */
export function CompanyLogo({ name, logo }: { name: string; logo?: string | null }) {
  return <span className="flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-md border bg-white">
    {logo ? <Image src={logo} alt="" width={40} height={40} unoptimized className="size-10 object-contain" /> : <Identicon name={name} className="size-12" />}
  </span>;
}
