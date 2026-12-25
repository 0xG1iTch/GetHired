import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/shell/page-header";

export const metadata: Metadata = { title: "Your data" };

// Public, so a student can read it before signing in. Change it in the same pull request as the behaviour it describes.
const sections: { title: string; points: string[] }[] = [
  {
    title: "What GetHired keeps",
    points: [
      "The basic account details GitHub sends when you sign in, such as your username and email, and your 42 login if you connect it.",
      "The names and links of the public repositories you choose, and of your finished 42 projects if you connect 42.",
      "The skills, career path, preferences, event interests, goals and applications you add.",
      "The experiences and stories you write, private or shared, the links and the one-line text of your public profile, and the offers, companies and events you add.",
      "The text of your CV, if you add one. Your browser reads the file, so we never receive the file itself. We save the jobs in that text to My experiences, with their dates, for you only. They are counted or shown to others only if you choose it.",
      "How many times you used the AI each day, to keep the daily limit. The questions themselves are not saved.",
      "The feedback you send about the app, until you delete it.",
      "How many times each page and a few buttons are used each day, and which skills, roles, cities and companies are searched. We save only these totals: no account, no address, no device, and no word you typed that isn't one of those. Your browser remembers what it did today, so we can count people without knowing them. If it asks sites not to track you, it sends nothing.",
    ],
  },
  {
    title: "Who can see it",
    points: [
      "Your CV, profile, skills, goals, applications, experiences and the stories you keep for yourself are private to you, until you choose to share a part.",
      "Your public profile is closed at first. If you open it, signed-in students can see only the parts you ticked: links, skills, what you look for, stories under your name, and the projects you gave a status. My profile shows a preview, and you can close it at any time.",
      "If you turn on Students can ask me about a company, signed-in students see your 42 login, your field and type of work there, and a link to your open public profile. Turn it off, or close your profile, and you leave the list at once.",
      "A question or answer about a company shows only after a reviewer reads it. Readers never see who asked. Your answer shows your 42 login only if you choose it.",
      "A story says if it is yours, a friend's or something you heard. Only your own work can ever be counted.",
      "You are counted at a company only if you press Count me. A number shows only from 3 students, and never with names. It also helps order the offers: at the same fit, a company where more 1337 students worked comes first.",
      "The button under your CV says yes to four things at once, for the jobs it names: the number of students, the years, intern or job, and the skills you share. Each fact shows only when at least 3 students share it, without your name. One tap stops all of it, and My experiences has a switch for each.",
      "Your skills are used for a company only if you turn that on in My experiences. A skill shows only when at least 3 students hired there in the last 3 years confirmed it, without names or numbers.",
      "After a refusal, your skills are compared with those of hired students only if you turn that on for that company. A skill shows only when at least 3 students are on each side, without names or numbers.",
      "A story is public to signed-in students only after you send it and a reviewer approves it. You choose each time: show your 42 login, which opens your public profile if you have one, or stay anonymous. You can hide your login again at any time.",
      "An offer you add is private to you. If you share it, a reviewer checks it first, then signed-in students see the offer but not who added it.",
      "If you add a company we don't know, or an event, only you see it until a reviewer checks its facts. Nobody sees who added it.",
      "A reviewer can use their own AI assistant, such as Claude or ChatGPT, to manage the offers, events and companies sent for review. It never gets your stories, your profile, your private offers or who sent something.",
      "Reviewers and their AI assistant read the feedback you send, the totals of use, and totals of preferences and features that at least 3 students share. They never see who.",
      "Answers from our student form are shown only for people who agreed to be quoted, without their name, year, city or campus.",
    ],
  },
  {
    title: "What the AI receives",
    points: [
      "An outside AI service answers your questions. It gets the questions in your current chat, your confirmed and suggested skills with their project names, your career path, the type of work and cities you want, the job listings (with the facts of offers you added) how you fit them, approved stories and the answers from our student form. It also turns those stories and answers into numbers, so they can be searched by meaning.",
      "When you add a GitHub repository, it also gets short extracts from up to 8 of its public files, to suggest your skills.",
      "If you press Read it with AI when adding an offer, it gets the text you pasted, once, after we take out the email addresses and phone numbers we find. Find skills in a text works on your device, so that text is never sent.",
      "Questions and answers about a company are never sent to it.",
      "Your CV, goals, tracked applications, event interests, private experiences and stories, dates and pay are never sent to it by the app. Leave personal details out of your questions.",
      "Every section works without AI. In the career agent, choose Guided steps above the question box.",
    ],
  },
  {
    title: "What we don't keep",
    points: [
      "Your GitHub and 42 access keys. Each one is used while connecting, then dropped.",
      "The content of your repositories.",
      "The job descriptions and event texts you paste. We keep only the facts you confirm. A screenshot is read in your browser, so we never receive it.",
      "Your application emails. Apply by email opens your own mail app, and GetHired never sends anything for you.",
    ],
  },
  {
    title: "How to remove it",
    points: [
      "In My experiences, stop being counted or delete an experience. In Student stories, hide your login or withdraw a story. Open an offer you added to delete it. In Companies and Events, remove one you added until a reviewer publishes it. What was already published stays, without your name; a reviewer can take it down. Withdrawn stories disappear at once, with the practice tips that used them.",
      "On a company page, under Ask students, withdraw a question or an answer you sent. Its text is erased at once.",
      "In My CV, open My CV text to delete it.",
      "In Send feedback, delete what you sent. Its text is erased at once.",
      "In Settings, you can disconnect 42 or delete your account. Deleting removes your profile, projects, experiences, stories, questions, answers, feedback and counts for good.",
    ],
  },
];

export default function PrivacyPage() {
  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-8 sm:px-8 sm:py-10">
      <PageHeader title="Your data">What GetHired keeps about you, who sees it, and how to remove it.</PageHeader>
      {sections.map(({ title, points }) => (
        <section key={title} className="mb-8 max-w-[65ch]">
          <h2 className="mb-3 text-xl font-semibold">{title}</h2>
          <ul className="flex list-disc flex-col gap-2 pl-5">
            {points.map((point) => <li key={point}>{point}</li>)}
          </ul>
        </section>
      ))}
      <Link href="/" className="text-primary underline">Back to GetHired</Link>
    </main>
  );
}
