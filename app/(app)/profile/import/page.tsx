import { redirect } from "next/navigation";

// Preserve bookmarks to the former repository picker.
export default function ImportPage() {
  redirect("/connections");
}
