import { redirect } from "next/navigation";

// A returning student lands on the shortlist (UX-01). Signed-out visitors go on to /sign-in from there.
export default function Home() {
  redirect("/opportunities");
}
