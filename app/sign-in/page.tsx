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
      </div>
      <Link className="flex gap-2 items-center text-sm" href="/"><ArrowLeft size={16}/>Back to home</Link>
    </section>
    <div className="access-art"><div className="grid-paper"/><Campus/></div>
  </main>;
}
