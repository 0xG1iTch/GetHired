import Link from "next/link";
export default function MissingRole() { return <><h1 className="text-3xl font-semibold">Role not available</h1><p className="my-4">It may no longer match your preferences or be available from its source.</p><Link href="/opportunities" className="underline">Back to shortlist</Link></>; }
