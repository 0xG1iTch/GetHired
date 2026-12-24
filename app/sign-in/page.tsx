import Link from "next/link";
import {ThemeToggle} from "@/components/shell/theme-toggle";
import {ArrowLeft,ArrowUpRight} from "lucide-react";
import {Brand} from "@/components/landing/brand";
import {Campus} from "@/components/landing/campus";
export const metadata={title:"Sign in"};
export default async function SignInPage({searchParams}:PageProps<"/sign-in">){
  const {error}=await searchParams;
  return <main className="access">
    <section>
      <div className="flex items-center justify-between"><Link href="/"><Brand/></Link><ThemeToggle/></div>
      <div><div className="micro section-id">GetHired for 1337</div>
        <h1>Sign in to GetHired<span>.</span></h1>
        <p>You choose which public repositories to add after signing in. You can connect 42 later under Connected accounts.</p>
        {error&&<p role="alert" className="text-destructive">GitHub sign-in failed. Please try again.</p>}
        <a className="pill ink" href="/auth/sign-in">Continue with GitHub <ArrowUpRight/></a>
        <p className="text-sm">Next, review your projects and confirm the skills you used.</p>
        <p className="text-sm">Your experiences stay private unless you choose to share them. <Link href="/privacy" className="underline">See what we keep</Link></p>
      </div>
      <Link className="flex gap-2 items-center text-sm" href="/"><ArrowLeft size={16}/>Back to home</Link>
    </section>
    <div className="access-art"><div className="grid-paper"/><Campus/></div>
  </main>;
}
