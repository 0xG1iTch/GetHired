import Link from "next/link";
import {ArrowLeft,ArrowUpRight} from "lucide-react";
import {Brand} from "@/components/landing/brand";
import {Campus} from "@/components/landing/campus";
export const metadata={title:"Sign in"};
export default async function SignInPage({searchParams}:PageProps<"/sign-in">){
  const {error}=await searchParams;
  return <main className="access">
    <section>
      <Link href="/"><Brand/></Link>
      <div><div className="micro section-id">GetHired for 1337</div>
        <h1>Sign in to GetHired<span>.</span></h1>
        <p>We’ll import the names and links of your public GitHub repositories. You can connect 42 later under Connected accounts.</p>
        {error&&<p role="alert" className="text-destructive">GitHub sign-in failed. Please try again.</p>}
        <a className="pill ink" href="/auth/sign-in">Continue with GitHub <ArrowUpRight/></a>
        <p className="text-sm">Next, review your projects and confirm the skills you used.</p>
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
          <Button asChild size="lg" className="h-12 px-6 text-base"><a href="/auth/sign-in">Continue with GitHub</a></Button>
          <p className="text-sm text-muted-foreground">Choose which public repositories to import after signing in.</p>
        </div>
        <p className="max-w-[48ch] text-sm text-muted-foreground">
          You connect 42 Intra after signing in. Your experiences stay private unless you choose to share them.{" "}
          <Link href="/privacy" className="text-primary underline">See what we keep</Link>
        </p>
      </div>
      <Link className="flex gap-2 items-center text-sm" href="/"><ArrowLeft size={16}/>Back to home</Link>
    </section>
    <div className="access-art"><div className="grid-paper"/><Campus/></div>
  </main>;
}
