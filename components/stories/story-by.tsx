import Link from "next/link";
import { type ToldBy, toldText } from "@/lib/story";
import type { Author } from "@/services/stories";

/** Who a story is about, and its author when they show their name. Their contact links are on their profile, never on the story. */
export const StoryBy = ({ toldBy = "me", author }: { toldBy?: ToldBy; author?: Author }) => <span className="story-by"><b data-told={toldBy}>{toldText[toldBy]}</b>
  <span>{!author ? "Anonymous" : author.hasProfile ? <>by <Link href={`/people/${encodeURIComponent(author.login)}`}>{author.login}</Link></> : `by ${author.login}`}</span></span>;
