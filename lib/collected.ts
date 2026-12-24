// UX-94: stories the team collected. The rules are here so the connector, the page and the tests read the same ones.
import { z } from "zod";
import { Field } from "./contracts";
import { hasContact } from "./story";
import type { FormStory } from "./survey";

export const sources = { friend: "A friend told our team, and agreed to share it", online: "Its author published it online" } as const;
/** `link` opens the page its author published. A friend's story has none. */
export type CollectedStory = FormStory & { source: keyof typeof sources; link: string | null; from1337: boolean | null; year: number | null };

const text = (min: number, max: number) => z.string().trim().min(min).max(max).refine((v) => !hasContact(v), "Leave out links, emails, @names and phone numbers.");
const fact = (max: number) => z.preprocess((v) => v === "" ? null : v, text(2, max).nullable());
const list = (max: number) => z.array(text(2, 80)).max(max);
// Anyone must be able to open it. A chat, a group or somebody's profile isn't a published story.
const closed = /(^|\.)(whatsapp\.com|wa\.me|t\.me|telegram\.(org|me)|discord\.(com|gg)|slack\.com|messenger\.com|mail\.google\.com)$/;
export const StoryLink = z.string().trim().max(500).refine((v) => URL.canParse(v) && new URL(v).protocol === "https:", "Give the full https address of the page.")
  .refine((v) => !URL.canParse(v) || !closed.test(new URL(v).hostname) && !/facebook\.com\/groups\//.test(v), "A chat or a group is private. Ask the person, then send it with source: friend.")
  .refine((v) => !/linkedin\.com\/in\//.test(v), "This is a person's profile. Give the link of the post or article itself.");
export const storyFacts = {
  title: text(3, 120), kind: z.enum(["work", "application"]), field: Field.nullable(), url: StoryLink, from_1337: z.boolean().nullable(),
  year: z.number().int().min(2010).max(new Date().getFullYear()).nullable(), route: fact(200), steps: list(8), asked: list(10), ending: fact(300), advice: fact(600),
};
export const CollectedInput = z.strictObject({ ...storyFacts, company: z.string().trim().min(2).max(100), source: z.enum(["friend", "online"]), url: StoryLink.nullable(), agreed: z.boolean() })
  .refine((s) => s.source !== "online" || s.url, { path: ["url"], message: "A story found online needs the link of its page." })
  .refine((s) => s.source !== "friend" || !s.url, { path: ["url"], message: "A friend's story has no link. If they published it themselves, send source: online." })
  .refine((s) => s.source !== "friend" || s.agreed, { path: ["agreed"], message: "Ask them first. Send agreed: true only when they said yes to showing it on GetHired without their name." })
  .refine((s) => s.steps.length + s.asked.length > 0 || s.ending || s.advice, { path: ["story"], message: "It says nothing yet: give the steps, what they were asked, how it ended or their advice." });
