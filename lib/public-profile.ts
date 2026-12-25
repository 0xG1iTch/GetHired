// What other students may see of a student. The database applies the same rule: supabase/migrations/20261224100000_told_by_and_profiles.sql.
import { z } from "zod";

export const profileParts = ["42", "github", "linkedin", "website", "path", "skills", "stories", "projects"] as const;
export type ProfilePart = (typeof profileParts)[number];

/** Any LinkedIn profile address, with or without https, a country or tracking, to one form. Null when it isn't a person's page. */
export function linkedinUrl(text: string): string | null {
  const name = /^(?:https?:\/\/)?(?:[a-z]{2,3}\.)?linkedin\.com\/in\/([^/?#\s]{2,150})/i.exec(text.trim())?.[1];
  return name ? `https://www.linkedin.com/in/${name}` : null;
}
export function websiteUrl(text: string): string | null {
  const typed = text.trim(), url = URL.parse(/^https?:\/\//i.test(typed) ? typed.replace(/^http:/i, "https:") : `https://${typed}`);
  return url && url.protocol === "https:" && /\.[a-z]{2,}$/i.test(url.hostname) && !url.username && !url.password && url.href.length <= 190 ? url.href : null;
}
const link = (read: (text: string) => string | null, message: string) => z.string().trim().max(400).transform((text, ctx) => {
  if (!text) return null;
  const url = read(text);
  if (!url) ctx.addIssue({ code: "custom", message });
  return url;
});
export const PublicProfileInput = z.strictObject({
  isOpen: z.boolean(),
  about: z.string().trim().max(160, "Keep it under 160 characters.").refine((text) => text.length !== 1, "Write a few words, or leave it empty.").transform((text) => text || null),
  linkedin: link(linkedinUrl, "Paste the address of your LinkedIn profile, like linkedin.com/in/your-name."),
  website: link(websiteUrl, "Paste a full web address, like your-site.com."),
  shows: z.array(z.enum(profileParts)).max(profileParts.length),
});
export type PublicProfileSettings = z.output<typeof PublicProfileInput>;
export const closedProfile: PublicProfileSettings = { isOpen: false, about: null, linkedin: null, website: null, shows: [] };

/** Where a project stands, in the order a student goes through them (UX-102). */
export const stages = { planning: "Planning", working: "Working on it", finished: "Finished" } as const;
export const Stage = z.enum(["planning", "working", "finished"]);
export type Stage = z.infer<typeof Stage>;

export const StudentProfile = z.object({
  login: z.string(), open: z.boolean(), about: z.string().nullable(), intra: z.boolean(), github: z.string().nullable(), linkedin: z.string().nullable(), website: z.string().nullable(),
  path: z.object({ id: z.string().nullable(), engagement: z.enum(["internship", "job"]), cities: z.array(z.string()), remote: z.boolean() }).nullable(),
  skills: z.array(z.string()).nullable(), stories: z.array(z.object({ id: z.uuid(), company: z.string() })).nullable(),
  projects: z.array(z.object({ name: z.string(), about: z.string().nullable(), stage: Stage, url: z.string().nullable(), skills: z.array(z.string()) })).nullish(),
});
export type StudentProfile = z.infer<typeof StudentProfile>;
