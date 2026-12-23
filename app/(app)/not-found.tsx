import Link from "next/link";
import { PageHeader } from "@/components/shell/page-header";

export default function NotFound() {
  return (
    <>
      <PageHeader title="This page isn't available">It may have been deleted, or the link is wrong.</PageHeader>
      <Link href="/opportunities" className="text-primary underline">See the live offers</Link>
    </>
  );
}
