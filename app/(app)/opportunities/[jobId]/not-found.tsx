import { PageHeader } from "@/components/shell/page-header";
import { BackLink } from "@/components/shell/trail";
import { Note } from "@/components/shell/note";

export default function MissingRole() {
  return <>
    <BackLink href="/opportunities" label="Live offers" />
    <PageHeader title="This offer isn't available to you">It may have closed, or it is outside your career preferences.</PageHeader>
    <Note title="Looking for the other type of work?" href="/settings/career" action="Change my career preferences">You see internships or jobs, depending on what you chose. Switching shows the other list.</Note>
    <Note title="Otherwise, it probably closed" href="/opportunities" action="See the live offers">We remove an offer when the employer closes it, or when nobody has checked it for 30 days.</Note>
  </>;
}
