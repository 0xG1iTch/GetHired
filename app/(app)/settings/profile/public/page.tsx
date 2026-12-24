import type { Metadata } from "next";
import { Eye, EyeOff } from "lucide-react";
import { Note } from "@/components/shell/note";
import { PageHeader } from "@/components/shell/page-header";
import { ProfileTabs } from "@/components/profile/profile-tabs";
import { PublicProfileForm } from "@/components/profile/public-profile-form";
import { StudentCard } from "@/components/profile/student-card";
import { identity } from "@/services/identity";
import { myPublicProfile, studentProfile } from "@/services/public-profile";
import { requireViewer } from "@/app/(app)/viewer";

export const metadata: Metadata = { title: "What students see" };

export default async function PublicProfilePage() {
  const viewer = await requireViewer();
  const [connections, saved] = await Promise.all([identity.listConnections(viewer), myPublicProfile(viewer)]);
  const login = (provider: "github" | "42") => connections.find((c) => c.provider === provider && c.status === "connected")?.login ?? null;
  const mine = login("42"), preview = mine ? await studentProfile(viewer, mine) : null;
  return <>
    <PageHeader title="What students see">Save your links once and your tailored CV uses them. Opening your profile to students is your choice, part by part.</PageHeader>
    <ProfileTabs at="public" />
    {!mine ? <Note title="Connect your 42 account first" href="/settings/connections" action="Connected accounts">Your profile opens under your 42 login, so students know you are one of them.</Note> : <>
      <PublicProfileForm saved={saved} login={mine} github={login("github")} />
      <section aria-labelledby="preview" className="mt-10">
        <h2 id="preview" className="flex items-center gap-3 text-xl font-semibold">{saved.isOpen ? <Eye size={20} aria-hidden="true" /> : <EyeOff size={20} aria-hidden="true" />}Preview</h2>
        <p className="mb-4 mt-1 text-muted-foreground">{saved.isOpen ? "This is exactly what they see." : preview ? "Your profile is closed. This is what they would see if you opened it." : "Your profile is closed. Save once to see the preview."}</p>
        {preview && <StudentCard profile={preview} level="h3" />}
      </section></>}
  </>;
}
