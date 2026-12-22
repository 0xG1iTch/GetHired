import type { Metadata } from "next";
import Link from "next/link";
import { Star, starPoints } from "@/components/shell/star";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = { title: "Sign in" };

const example = [
  { piece: "Webserv", role: "a project you finished" },
  { piece: "HTTP", role: "a skill you confirm" },
  { piece: "Backend intern", role: "a job that asks for it" },
];

export default async function SignInPage({ searchParams }: PageProps<"/sign-in">) {
  const { error } = await searchParams;
  return (
    <main className="grid flex-1 lg:grid-cols-2">
      <div className="flex flex-col justify-center gap-8 px-6 py-12 sm:px-12 lg:px-16">
        <p className="flex items-center gap-2 font-heading text-xl font-semibold">
          <Star className="size-6 text-primary" />
          GetHired
        </p>
        <div className="flex flex-col gap-4">
          <h1 className="max-w-[20ch] text-4xl leading-[1.05] font-semibold sm:text-5xl">
            See which jobs your 1337 projects already fit
          </h1>
          <p className="max-w-[48ch] text-lg text-muted-foreground">
            Then read what other 1337 students met in the interview, and practise that first.
          </p>
        </div>
        {/* Mohamed (A1): send failed sign-ins to /sign-in?error=1, enable the button and remove the demo link. */}
        <div className="flex flex-col items-start gap-3">
          {error && (
            <p role="alert" className="text-destructive">GitHub didn&apos;t sign you in. Try again.</p>
          )}
          <Button size="lg" className="h-12 px-6 text-base" disabled>Continue with GitHub</Button>
          <p className="text-sm text-muted-foreground">
            GitHub sign-in isn&apos;t ready yet.{" "}
            <Link href="/opportunities" className="font-semibold text-primary underline underline-offset-4">Open the demo</Link>
          </p>
        </div>
        <p className="max-w-[48ch] text-sm text-muted-foreground">
          You connect 42 Intra after signing in. Your experiences stay private unless you choose to share them.
        </p>
      </div>
      <div className="relative isolate flex items-center overflow-hidden bg-band px-6 py-16 text-band-foreground sm:px-12 lg:px-16">
        <svg aria-hidden="true" className="absolute inset-0 -z-10 size-full">
          <pattern id="zellige" width="100" height="100" patternUnits="userSpaceOnUse">
            <polygon points={starPoints} className="fill-band-foreground/5 stroke-band-foreground/20" />
          </pattern>
          <rect width="100%" height="100%" fill="url(#zellige)" />
        </svg>
        <figure className="w-full max-w-sm bg-band p-6">
          <ol className="flex flex-col gap-10">
            {example.map(({ piece, role }, i) => (
              <li key={piece} className="relative flex items-center gap-5">
                {i > 0 && <span aria-hidden="true" className="absolute bottom-full left-7 h-10 w-0.5 bg-saffron" />}
                <Star className="size-14 shrink-0 text-saffron" />
                <span>
                  <span className="block font-heading text-2xl font-semibold">{piece}</span>
                  {role}
                </span>
              </li>
            ))}
          </ol>
          <figcaption className="mt-8 text-sm">An example. Your own projects make your list.</figcaption>
        </figure>
      </div>
    </main>
  );
}
