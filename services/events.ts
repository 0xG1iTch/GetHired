// Owner: Aymane. Hackathons, competitions, conferences and meetups. Same rule as offers: a student's own until a reviewer publishes it.
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { AppError, type Viewer } from "@/lib/contracts";
import { similarEvents } from "@/lib/duplicates";
import { EventKind, EventPlace, eventRefusals, Topic, type TechEvent } from "@/lib/events";
import { isShortLink } from "@/lib/listing";
import { isLogo } from "./companies";
import { importClient } from "./identity/admin";
import { databaseFailure, requireIdentitySession } from "./identity/session";

const today = () => new Date().toISOString().slice(0, 10);
const Row = z.object({ id: z.uuid(), title: z.string(), kind: EventKind, organizer: z.string().nullable(), about: z.string().nullable(), topics: z.array(Topic), starts_on: z.string().nullable(), ends_on: z.string().nullable(),
  register_by: z.string().nullable(), place: EventPlace, city: z.string().nullable(), country: z.string().nullable(), url: z.string(), logo: z.string().nullable() });
const toEvent = ({ starts_on, ends_on, register_by, ...row }: z.infer<typeof Row>): TechEvent => ({ ...row, startsOn: starts_on, endsOn: ends_on, registerBy: register_by });
const columns = "id,title,kind,organizer,about,topics,starts_on,ends_on,register_by,place,city,country,url,logo";

/** Published events, and the ones this student added. RLS hides everyone else's. */
export async function listEvents(viewer: Viewer): Promise<TechEvent[]> {
  const { client } = await requireIdentitySession(viewer);
  const { data, error } = await client.from("events").select(columns).order("starts_on");
  databaseFailure(error);
  return z.array(Row).parse(data ?? []).map(toEvent);
}

const optional = (min: number, max: number, message: string) => z.string().trim().max(max, message).transform((t) => t || null).refine((t) => !t || t.length >= min, message);
const Day = z.union([z.literal("").transform(() => null), z.iso.date("Check the dates.")]);
export const EventFacts = z.object({
  title: z.string().trim().min(3, "Write the event's name.").max(120),
  kind: z.enum(EventKind.options, "Choose what kind of event it is."),
  organizer: optional(2, 100, "Write the organizer in 2 to 100 letters."), about: optional(5, 200, "Say what it is in 5 to 200 letters."),
  topics: z.array(Topic).max(4, "Choose up to 4 topics.").transform((t) => [...new Set(t)]),
  startsOn: Day, endsOn: Day, registerBy: Day,
  place: z.enum(EventPlace.options, "Choose where it happens."), city: optional(1, 80, "Check the city."), country: optional(2, 40, "Write the country in 2 to 40 letters."),
  url: z.url({ protocol: /^https$/, error: "Paste the full link of the event's page, starting with https://" }).max(300).refine((u) => !new URL(u).username, "This link can't be used.")
    .refine((u) => !isShortLink(u), "This is a short link. Open it, then paste the address of the page it leads to."),
  logo: z.string().max(40_000, "This logo is too large.").refine(isLogo, "We can't read this logo. Choose the image again.").transform((l) => l || null),
  different: z.boolean(), // the student says it isn't the similar one we showed them
}).strict();
export const EventInput = EventFacts
  .refine((e) => !e.endsOn || (e.startsOn && e.endsOn >= e.startsOn), "The last day can't come before the first one.")
  .refine((e) => !e.startsOn || (e.endsOn ?? e.startsOn) >= today(), "This event is over.")
  .refine((e) => e.place !== "abroad" || e.country, "Write the country.")
  .transform((e) => ({ ...e, city: e.place === "online" ? null : e.city, country: e.place === "abroad" ? e.country : null }));
/** The same fields on the student's form and on the Review page. */
export function eventFields(form: FormData) {
  const text = (name: string) => String(form.get(name) ?? "").trim();
  return { title: text("title"), kind: text("kind"), organizer: text("organizer"), about: text("about"), topics: form.getAll("topics"), startsOn: text("startsOn"), endsOn: text("endsOn"), registerBy: text("registerBy"),
    place: text("place"), city: text("city"), country: text("country"), url: text("url"), logo: text("logo"), different: form.get("different") === "on" };
}
const parsed = (raw: unknown) => {
  const result = EventInput.safeParse(raw);
  if (!result.success) throw new AppError("invalid", result.error.issues[0]?.message ?? "Check the form, then save again.");
  return result.data;
};
const toRow = (e: z.infer<typeof EventInput>) => ({ title: e.title, kind: e.kind, organizer: e.organizer, about: e.about, topics: e.topics, starts_on: e.startsOn, ends_on: e.endsOn, register_by: e.registerBy, place: e.place, city: e.city, country: e.country, url: e.url, logo: e.logo });
const DAILY = 5;

/** Saves an event for this student and sends it to a reviewer. */
export async function addEvent(viewer: Viewer, raw: unknown): Promise<string> {
  const event = parsed(raw), { client, user } = await requireIdentitySession(viewer);
  const [twin] = similarEvents({ ...event, id: null }, await listEvents(viewer));
  if (twin && !event.different) throw new AppError("invalid", `We may already have this event: ${twin.title}. If yours is a different one, tick the box that says so.`);
  const recent = await client.from("event_submissions").select("event_id", { count: "exact", head: true }).gte("created_at", new Date(Date.now() - 86_400_000).toISOString());
  databaseFailure(recent.error);
  if (!viewer.isReviewer && (recent.count ?? 0) >= DAILY) throw new AppError("invalid", `You can add ${DAILY} events a day. Try again tomorrow.`);
  const admin = importClient(), id = randomUUID();
  databaseFailure((await admin.from("events").insert({ id, ...toRow(event) })).error);
  const { error } = await admin.from("event_submissions").insert({ event_id: id, user_id: user.id });
  if (error) { await admin.from("events").delete().eq("id", id); databaseFailure(error); } // leave nothing behind that nobody owns
  return id;
}
const Mine = z.object({ event_id: z.string(), status: z.enum(["waiting", "published", "refused"]), reason: z.string().nullable() });
export type MyEvent = { status: z.infer<typeof Mine>["status"]; reason: string | null };
export async function myEvents(viewer: Viewer): Promise<Map<string, MyEvent>> {
  const { client } = await requireIdentitySession(viewer);
  const { data, error } = await client.from("event_submissions").select("event_id,status,reason");
  databaseFailure(error);
  return new Map(z.array(Mine).parse(data ?? []).map((row) => [row.event_id, { status: row.status, reason: row.reason }]));
}
/** Takes back an event that isn't public. A published one belongs to everyone. */
export async function removeEvent(viewer: Viewer, eventId: unknown): Promise<void> {
  const { user } = await requireIdentitySession(viewer), id = String(eventId), mine = (await myEvents(viewer)).get(id);
  if (!mine || mine.status === "published") throw new AppError("not-found", "This event changed. Reload the page.");
  databaseFailure((await importClient().from("event_submissions").delete().eq("event_id", id).eq("user_id", user.id).neq("status", "published")).error);
}

export async function getInterests(viewer: Viewer): Promise<Topic[]> {
  const { client, user } = await requireIdentitySession(viewer);
  const { data, error } = await client.from("profiles").select("interests").eq("user_id", user.id).maybeSingle();
  databaseFailure(error);
  return z.array(Topic).parse(data?.interests ?? []);
}
export async function saveInterests(viewer: Viewer, raw: unknown): Promise<void> {
  const interests = z.array(Topic).safeParse(raw);
  if (!interests.success) throw new AppError("invalid", "Choose topics from the list.");
  const { client, user } = await requireIdentitySession(viewer);
  databaseFailure((await client.from("profiles").upsert({ user_id: user.id, interests: [...new Set(interests.data)] }, { onConflict: "user_id", defaultToNull: false })).error);
}

/** Empty for anyone who isn't a reviewer. Never says who added it. */
export async function listEventsToReview(viewer: Viewer): Promise<(TechEvent & { isMine: boolean })[]> {
  const { client } = await requireIdentitySession(viewer);
  const { data, error } = await client.rpc("events_to_review");
  databaseFailure(error);
  return z.array(Row.extend({ is_mine: z.boolean() })).parse(data ?? []).map(({ is_mine, ...row }) => ({ ...toEvent(row), isMine: is_mine }));
}
/** Publishes what the reviewer checked, or refuses it (also takes a published one down) when `facts` is null. */
export async function reviewEvent(viewer: Viewer, eventId: unknown, facts: unknown, why?: unknown): Promise<void> {
  const reason = facts ? null : z.enum(eventRefusals).safeParse(why).data;
  if (!z.uuid().safeParse(eventId).success || reason === undefined) throw new AppError("invalid", "Choose a reason.");
  const { client } = await requireIdentitySession(viewer);
  const { error } = await client.rpc("review_event", { event: eventId, facts: facts ? toRow(parsed(facts)) : null, why: reason });
  if (error?.code === "42501") throw new AppError("not-found", "This event isn't waiting any more.");
  databaseFailure(error);
}
