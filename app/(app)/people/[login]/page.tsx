import type { Metadata } from "next";
import { Note } from "@/components/shell/note";
import { BackLink } from "@/components/shell/trail";
import { StudentCard } from "@/components/profile/student-card";
import { studentProfile } from "@/services/public-profile";
import { requireViewer } from "../../viewer";

export const metadata: Metadata = { title: "Student" };

// Closed and unknown look the same, so nobody can find out who has an account (ARCH-E19).
export default async function StudentPage({ params }: PageProps<"/people/[login]">) {
  const [{ login }, viewer] = await Promise.all([params, requireViewer()]);
  const profile = await studentProfile(viewer, decodeURIComponent(login).slice(0, 60));
  return <><BackLink href="/stories" label="Student stories" />
    {profile?.open ? <StudentCard profile={profile} /> : <Note title="This profile isn't open" href="/stories" action="Read student stories">The student closed it, or there is no student with this login.</Note>}</>;
}
