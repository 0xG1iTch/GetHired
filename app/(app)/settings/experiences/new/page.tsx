import { redirect } from "next/navigation";

// Adding a place and telling a story are one form now (UX-65). Old links keep working.
export default async function NewExperiencePage({ searchParams }: { searchParams: Promise<{ cv?: string }> }) {
  const { cv } = await searchParams;
  redirect(cv ? `/stories/new?cv=${encodeURIComponent(cv)}` : "/stories/new");
}
