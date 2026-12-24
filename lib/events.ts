// Hackathons, competitions and meetups: what an event is, whom it suits, and what a pasted announcement says. Safe in the browser.
import { z } from "zod";
import { cityIn, cityKey } from "./cities";
import { daysIn, linkIn, word } from "./listing";
import { roleById } from "./roles";

export const eventKinds = { hackathon: "Hackathon", competition: "Competition", conference: "Conference", workshop: "Workshop", meetup: "Meetup", "career-fair": "Career fair", program: "Programme" } as const;
export const topics = { ai: "AI", data: "Data", web: "Web", mobile: "Mobile", cloud: "Cloud and DevOps", security: "Security", systems: "Systems and devices", games: "Games", design: "Design", startups: "Startups", careers: "Finding work" } as const;
export const eventPlaces = { morocco: "In Morocco", online: "Online", abroad: "In another country" } as const;
const keys = <T extends string>(of: Record<T, string>) => Object.keys(of) as [T, ...T[]];
export const EventKind = z.enum(keys(eventKinds)), Topic = z.enum(keys(topics)), EventPlace = z.enum(keys(eventPlaces));
export type Topic = z.infer<typeof Topic>;
export type TechEvent = { id: string; title: string; kind: z.infer<typeof EventKind>; organizer: string | null; about: string | null; topics: Topic[]; startsOn: string | null; endsOn: string | null; registerBy: string | null;
  place: z.infer<typeof EventPlace>; city: string | null; country: string | null; url: string; logo: string | null };
export const eventRefusals = ["The link doesn't open this event", "The event is over", "We already have it", "It isn't about tech or careers", "The details don't match its page"] as const;

// What each role on the career map meets at an event.
const topicsOfRole: Record<string, Topic[]> = { backend: ["web", "cloud"], frontend: ["web", "design"], fullstack: ["web"], mobile: ["mobile"], qa: ["web"], systems: ["systems"], embedded: ["systems"], game: ["games", "systems"],
  devops: ["cloud"], cloud: ["cloud"], sysadmin: ["cloud", "systems"], security: ["security"], "data-analyst": ["data"], "data-engineer": ["data", "cloud"], "ml-engineer": ["ai", "data"], "ai-engineer": ["ai", "data"], "business-apps": ["web", "data"] };
export type Person = { interests: readonly Topic[]; roleId: string | null; cities: readonly string[] };
const said = (list: readonly Topic[]) => list.map((t) => topics[t]).join(" and ");
/** Why an event suits someone, in words. Empty when nothing they told us points to it. */
export function whyForYou(event: Pick<TechEvent, "topics" | "place" | "city">, person: Person): string[] {
  const chosen = event.topics.filter((t) => person.interests.includes(t)), role = roleById(person.roleId), path = role ? event.topics.filter((t) => topicsOfRole[role.id]?.includes(t) && !chosen.includes(t)) : [];
  const near = event.city && person.cities.some((c) => cityKey(c) === cityKey(event.city!));
  return [...(chosen.length ? [`You chose ${said(chosen)}`] : []), ...(role && path.length ? [`${said(path)} fits your path, ${role.title}`] : []), ...((chosen.length || path.length) && near ? [`It's in ${event.city}, one of your cities`] : [])];
}
export const isOver = (event: Pick<TechEvent, "startsOn" | "endsOn">, today: string) => (event.endsOn ?? event.startsOn ?? today) < today;
export const isClosed = (event: Pick<TechEvent, "registerBy">, today: string) => event.registerBy !== null && event.registerBy < today;
/** Events that suit the person first, then the soonest. Finished ones are gone, closed and undated ones go last. */
export function forPerson<T extends TechEvent>(events: readonly T[], person: Person, today: string): { event: T; why: string[] }[] {
  const late = (e: T) => Number(isClosed(e, today)) * 2 + Number(!e.startsOn);
  return events.filter((e) => !isOver(e, today)).map((event) => ({ event, why: whyForYou(event, person) }))
    .toSorted((a, b) => Number(!a.why.length) - Number(!b.why.length) || late(a.event) - late(b.event) || (a.event.startsOn ?? "").localeCompare(b.event.startsOn ?? "") || a.event.title.localeCompare(b.event.title));
}

const monthNames = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const parts = (iso: string) => ({ day: Number(iso.slice(8)), month: monthNames[Number(iso.slice(5, 7)) - 1], year: iso.slice(0, 4) });
/** "26 to 28 April 2027". */
export function whenText({ startsOn, endsOn }: Pick<TechEvent, "startsOn" | "endsOn">): string {
  if (!startsOn) return "Date not announced yet";
  const a = parts(startsOn), b = parts(endsOn ?? startsOn);
  if (startsOn === (endsOn ?? startsOn)) return `${a.day} ${a.month} ${a.year}`;
  return a.year !== b.year ? `${a.day} ${a.month} ${a.year} to ${b.day} ${b.month} ${b.year}` : `${a.day}${a.month === b.month ? "" : ` ${a.month}`} to ${b.day} ${b.month} ${b.year}`;
}
const DAY = 86_400_000;
export function registerText({ registerBy }: Pick<TechEvent, "registerBy">, today: string): string | null {
  if (!registerBy) return null;
  const { day, month } = parts(registerBy), left = Math.round((Date.parse(registerBy) - Date.parse(today)) / DAY);
  return left < 0 ? `Registration closed on ${day} ${month}` : left === 0 ? "Last day to register" : `Register by ${day} ${month}, ${left === 1 ? "1 day" : `${left} days`} left`;
}
export const whereText = ({ place, city, country }: Pick<TechEvent, "place" | "city" | "country">) => place === "online" ? "Online" : [city, place === "abroad" ? country : null].filter(Boolean).join(", ") || eventPlaces[place];
/** Opens a ready entry in Google Calendar. All-day events end on the next day there. */
export function calendarLink(event: Pick<TechEvent, "title" | "startsOn" | "endsOn" | "url" | "place" | "city" | "country">): string | null {
  if (!event.startsOn) return null;
  const flat = (iso: string) => iso.replaceAll("-", ""), after = new Date(Date.parse(event.endsOn ?? event.startsOn) + DAY).toISOString().slice(0, 10);
  return `https://calendar.google.com/calendar/render?${new URLSearchParams({ action: "TEMPLATE", text: event.title, dates: `${flat(event.startsOn)}/${flat(after)}`, details: event.url, location: whereText(event) })}`;
}

// ---- Reading a pasted announcement, with plain rules ----

const kindWords: [z.infer<typeof EventKind>, RegExp][] = [["hackathon", word("hackath?ons?|ideathons?|datathons?")], ["competition", word("ctf|capture the flag|comp[ée]titions?|concours|challenge")], ["career-fair", word("(?:job|career) fairs?|forum (?:de |du )?(?:recrutement|l['’]emploi)|salon de l['’]emploi")],
  ["meetup", word("meet-?ups?|afterwork")], ["workshop", word("workshops?|ateliers?|bootcamps?|masterclass|webinars?|webinaires?")], ["program", word("summer of code|fellowship|programme de formation|incubat\\p{L}*|acc[ée]l[ée]rat\\p{L}*")], ["conference", word("conf[ée]rences?|summits?|sommets?|expo|exhibitions?|exhibiting|salons?|forums?|congress|symposium|devfest")]];
const topicWords: [Topic, RegExp][] = [["ai", word("ai|ia|agentic|llms?|machine learning|artificial intelligence|intelligence artificielle")], ["data", word("data|donn[ée]es|big data")], ["web", word("web|frontend|backend|full[- ]?stack|javascript|react")], ["mobile", word("mobile|android|ios|flutter")],
  ["cloud", word("cloud|devops|kubernetes|infrastructures?")], ["security", word("cyber\\p{L}*|security|s[ée]curit[ée]|ctf|pwn")], ["systems", word("embedded|iot|robotics|robotique|operating systems|kernel|hardware|embarqu[ée]s?")], ["games", word("game (?:jam|dev\\p{L}*)|gaming|jeux vid[ée]o")], ["design", word("ux|ui|design(?:ers?)?")],
  ["startups", word("start-?ups?|entrepreneur\\p{L}*|investors?|investisseurs?|pitch|innovation")], ["careers", word("recrutement|careers?|carri[èe]res?|emploi|recruit(?:ers|ment)")]];
const countries: [string, RegExp][] = [["Saudi Arabia", word("saudi(?: arabia)?|riyadh|jeddah|arabie saoudite")], ["United Arab Emirates", word("dubai|abu dhabi|uae|[ée]mirats")], ["Egypt", word("egypt|cairo|[ée]gypte|le caire")], ["Tunisia", word("tunisia|tunis|tunisie")], ["Senegal", word("senegal|dakar|s[ée]n[ée]gal")],
  ["France", word("france|paris|lyon|toulouse")], ["Spain", word("spain|madrid|barcelona|espagne|barcelone")], ["Germany", word("germany|berlin|munich|allemagne")], ["United Kingdom", word("united kingdom|uk|london|londres")], ["United States", word("usa|united states|san francisco|new york")], ["Canada", word("canada|montr[ée]al|toronto")]];
const tidy = (line: string) => line.replace(/[\p{Extended_Pictographic}\uFE0F\u20E3\u200D]/gu, " ").replace(/#(?=\p{L})/gu, "").replace(/\s+/g, " ").trim();
const announce = /^(?:registrations? (?:is|are) (?:now )?open|inscriptions? ouvertes?|save the date|join us(?: for)?|now open|announcing|event|[ée]v[ée]nement)\s*[:!–—-]\s*/i;

/** The days behind "before" or "until". The rest of the line can give the day of the event. */
function closingIn(line: string, today: string): string[] {
  const after = line.split(/(?<!\p{L})(?:by|before|until|deadline|closes?|avant|jusqu\p{L}*|limite|cl[ôo]ture)(?!\p{L})/iu).slice(1).join(" "), clause = daysIn(after.split(/[,;.]\s/)[0], today);
  return clause.length ? clause : daysIn(after, today).slice(0, 1).concat(daysIn(line, today)).slice(0, 1);
}
export type EventDraft = { title: string; kind: string; organizer: string; about: string; topics: Topic[]; startsOn: string; endsOn: string; registerBy: string; place: string; city: string; country: string; url: string };
/** Only what the text says. The student checks it, and empty stays empty. */
export function readEvent(text: string, today = new Date().toISOString().slice(0, 10)): EventDraft {
  const lines = text.split(/\n+/).map(tidy).filter(Boolean), sentences = text.split(/(?<=[.!?])\s|\n+/).map(tidy).filter(Boolean);
  const names = (line: string) => kindWords.some(([, of]) => of.test(line)), first5 = lines.slice(0, 5);
  const top = ((/20\d\d/.test(lines[0] ?? "") || names(lines[0] ?? "") ? lines[0] : first5.find((line) => names(line) && line.length <= 100)) ?? lines[0] ?? "").replace(announce, "");
  const title = (/^(.{6,}?)(?:\s*[:|]\s|,?\s+(?:le|du|on|from)\s+\d)/.exec(top)?.[1] ?? top).replace(/[\s.!:]+$/, "").slice(0, 120);
  const kind = [title, text].flatMap((part) => kindWords.filter(([, of]) => of.test(part)).map(([k]) => k))[0] ?? "";
  const byLine = lines.find((line) => /regist|inscri|apply|postul|deadline|candidat/i.test(line) && /(?<!\p{L})(?:by|before|until|deadline|closes?|avant|jusqu|limite|cl[ôo]ture)/iu.test(line) && daysIn(line, today).length), closing = byLine ? closingIn(byLine, today) : [], registerBy = closing.at(-1) ?? "";
  const days = daysIn(text, today).filter((d) => !closing.includes(d)), first = days[0] ?? "", last = days.filter((d) => Date.parse(d) - Date.parse(first) < 120 * DAY).at(-1) ?? "";
  const city = cityIn(text), country = countries.find(([, of]) => of.test(text))?.[0] ?? "", online = word("online|virtual|virtuel(?:le)?|en ligne|distanciel|zoom").test(text);
  const place = city ? "morocco" : country ? "abroad" : online ? "online" : "";
  return { title, kind, organizer: /(?:organi[sz][ée]e?d? (?:by|par)|hosted by|presented by)\s+([\p{Lu}\p{N}][^.,\n]{2,80})/u.exec(text)?.[1].trim() ?? "", about: sentences.find((s) => s.length >= 40 && s.length <= 200 && !s.includes(title) && !/https?:/.test(s)) ?? "",
    topics: topicWords.map(([topic, of]) => [topic, text.search(of)] as const).filter(([, at]) => at >= 0).toSorted((a, b) => a[1] - b[1]).slice(0, 4).map(([topic]) => topic),
    startsOn: first, endsOn: last === first ? "" : last, registerBy, place, city, country: place === "abroad" ? country : "", url: linkIn(text).link };
}
