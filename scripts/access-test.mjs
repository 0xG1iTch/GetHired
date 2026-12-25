// A8: asks the public API for every private table and record by ID, as the wrong student and signed out (T12, ARCH-68, ARCH-69).
// Local database only: node --env-file=.env.development.local scripts/access-test.mjs
import { randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";

const { SUPABASE_URL: url, SUPABASE_PUBLISHABLE_KEY: key, SUPABASE_SECRET_KEY: secret } = process.env;
if (!["127.0.0.1", "localhost"].includes(new URL(url).hostname)) throw new Error("This test creates accounts, so it only runs on the local database.");
const connect = (k) => createClient(url, k, { auth: { persistSession: false } });
const admin = connect(secret), signedOut = connect(key), run = randomUUID().slice(0, 8);
const must = async (query) => { const { data, error } = await query; if (error) throw new Error(error.message); return data; };
const failures = [], users = [];
const check = (ok, what) => { if (!ok) failures.push(what); };

async function student(name) {
  const email = `access-${name}-${run}@example.com`, password = randomUUID();
  const { data, error } = await admin.auth.admin.createUser({ email, password, email_confirm: true });
  if (error) throw error;
  users.push(data.user.id);
  const db = connect(key);
  const signedIn = await db.auth.signInWithPassword({ email, password });
  if (signedIn.error) throw signedIn.error;
  return { id: data.user.id, db };
}

const source = `access-${run}`;
try {
  const a = await student("a"), b = await student("b");
  const add = (table, row) => must(admin.from(table).insert(row).select().single());

  // One record of A's in every private table. The 42 offer is one that only A may see.
  await must(admin.from("sources").insert({ id: source, name: "Access test", scope: "42", allow_retrieve: true, allow_display: true, allow_store: true, allow_rank: true, allow_send_to_model: true, permission_ref: "test", attribution: "test", reviewed_on: "2026-12-23", is_fictional: true }));
  const project = await add("projects", { user_id: a.id, source: "manual", name: "Private project" });
  const job = await add("jobs", { source_id: source, external_id: source, company_id: "atlas-labs", title: "Private offer", field: "backend", engagement: "internship", country: "MA", remote: "no", posted_on: "2026-12-20", last_checked_at: new Date().toISOString(), apply_url: "https://example.com/private", is_fictional: true });
  const experience = await add("experiences", { user_id: a.id, company_id: "atlas-labs", field: "backend", engagement: "internship", role_title: "Private role", year: 2026, kind: "work", started_work: true, outcome: "started" });
  const story = await add("stories", { user_id: a.id, experience_id: experience.id, draft: { advice: "Private draft" } });
  const version = await add("story_versions", { story_id: story.id, revision: 1, status: "submitted", company_id: "atlas-labs", field: "backend", engagement: "internship", year: 2026, kind: "work", stages: [], themes: ["Private"] });
  const question = await add("company_questions", { user_id: a.id, company_id: "atlas-labs", body: "Private question, waiting" });
  await add("question_reports", { post_id: question.id, reporter_id: a.id, reason: "Private reason" });
  const event = await add("events", { title: "Private event", kind: "hackathon", url: `https://example.com/${run}`, place: "online" });
  const collected = await add("collected_stories", { company_id: "atlas-labs", title: "Hidden team story", kind: "work", source: "online", url: `https://example.com/${run}`, advice: "Hidden" });
  await add("feedback", { user_id: a.id, kind: "idea", body: "Private feedback" });
  await add("usage_counts", { day: "2026-01-01", kind: "page", what: `test ${run}` });
  const day = new Date().toISOString().slice(0, 10);
  const own = { user_id: a.id };
  const records = { // table: [how to find A's row, a change B might try]
    projects: [{ id: project.id }, { name: "changed" }],
    jobs: [{ id: job.id }, { title: "changed" }],
    experiences: [{ id: experience.id }, { role_title: "changed" }],
    stories: [{ id: story.id }, { draft: {} }],
    story_versions: [{ id: version.id }, { status: "approved" }],
    evidence: [{ id: (await add("evidence", { user_id: a.id, project_id: project.id, skill: "http", claim: "Private claim", source_ref: "student-reported", status: "confirmed" })).id }, { status: "rejected" }],
    provider_identities: [{ id: (await add("provider_identities", { user_id: a.id, provider: "42", provider_user_id: source, login: source, status: "connected" })).id }, { login: "changed" }],
    story_reports: [{ id: (await add("story_reports", { version_id: version.id, reporter_id: a.id, reason: "It looks false" })).id }, { reason: "Something else" }],
    profiles: [own, { min_monthly_mad: 1 }], reviewers: [own, own], ai_testers: [own, own],
    career_goals: [own, { skill: "sql" }], career_decisions: [own, { stage: "applied" }], public_profiles: [own, { is_open: true }], cvs: [own, { body: "changed ".repeat(10) }],
    story_vectors: [{ version_id: version.id }, { model: "changed" }],
    company_questions: [{ id: question.id }, { status: "approved" }], question_reports: [{ post_id: question.id }, { reason: "changed" }],
    job_submissions: [own, { status: "published" }], company_submissions: [own, { status: "published" }],
    events: [{ id: event.id }, { published: true }], collected_stories: [{ id: collected.id }, { published: true }], feedback: [own, { status: "done" }], usage_counts: [{ what: `test ${run}` }, { times: 9 }], event_submissions: [own, { status: "published" }], admin_changes: [own, { label: "changed" }],
    ai_usage: [own, { used: 0 }], intra_offer_access: [own, { valid_until: "2030-01-01" }],
  };
  await must(admin.from("profiles").upsert(own));
  for (const [table, row] of [["job_submissions", { ...own, job_id: job.id, status: "waiting" }], ["company_submissions", { ...own, company_id: "atlas-labs" }], ["event_submissions", { ...own, event_id: event.id }], ["admin_changes", { ...own, action: "change", kind: "offer", item_id: job.id, label: "Private change" }], ["reviewers", own], ["ai_testers", own], ["ai_usage", { ...own, day, kind: "question", used: 3 }],
    ["story_vectors", { version_id: version.id, model: "check", embedding: JSON.stringify(Array(1536).fill(1)) }],
    ["career_goals", { ...own, skill: "http", target_day: "2027-01-01" }], ["career_decisions", { ...own, job_id: job.id, stage: "saved" }], ["public_profiles", { ...own, about: "Private card" }], ["cvs", { ...own, body: "Fictional CV text. ".repeat(5), source: "text" }],
    ["intra_offer_access", { ...own, job_id: job.id, valid_until: "2030-01-01T00:00:00Z" }]]) await must(admin.from(table).insert(row));

  // Nobody may forget a new table here: the API's own list decides what must be covered.
  const spec = await (await fetch(`${url}/rest/v1/`, { headers: { apikey: secret } })).json();
  const tables = Object.keys(spec.definitions ?? {});
  check(tables.length > 0, "could not list the tables");
  const shared = ["companies", "company_aliases", "sources", "ai_days", "offer_checks", "settings", "market_days", "research"]; // the catalogue, and what everyone may read but nobody may write: checked below
  for (const table of tables) check(table === "delivery_receipts" || table in records || shared.includes(table), `${table} is not covered by this test`);

  // Delivery is RPC-only. Even the owner must not edit or read receipts directly.
  const operation = randomUUID();
  check(await must(a.db.rpc("claim_delivery",{channel_name:"request",operation_id:operation})) === true, "could not reserve a delivery");
  for (const db of [a.db,b.db,signedOut]) {
    check(!!(await db.from("delivery_receipts").select()).error,"direct receipt read allowed");
    check(!!(await db.from("delivery_receipts").delete().eq("operation",operation)).error,"direct receipt removal allowed");
  }
  check(await must(a.db.rpc("claim_delivery",{channel_name:"request",operation_id:operation})) === false,"delivery was reset");

  // The tests below prove nothing if A's rows aren't there, or if A can't read their own.
  const before = {};
  for (const [table, [where]] of Object.entries(records)) {
    before[table] = JSON.stringify(await must(admin.from(table).select().match(where)));
    check(before[table] !== "[]", `${table}: the test record is missing`);
  }
  for (const table of ["projects", "evidence", "experiences", "stories", "jobs", "career_goals"])
    check((await a.db.from(table).select().match(records[table][0])).data?.length === 1, `${table}: A can't read their own record`);

  for (const [who, db] of [["B", b.db], ["signed out", signedOut]]) {
    for (const [table, [where, change]] of Object.entries(records)) {
      const read = await db.from(table).select().match(where);
      check(!read.data?.length, `${who} read ${table} by ID`);
      check(!JSON.stringify(read.error ?? "").includes("Private"), `${who} got private text in an error from ${table}`);
      const all = JSON.stringify((await db.from(table).select()).data ?? []);
      check(!all.includes(a.id) && !all.includes("Private"), `${who} found A in the whole of ${table}`);
      await db.from(table).update(change).match(where);
      await db.from(table).delete().match(where);
      if (table !== "jobs") await db.from(table).insert({ ...JSON.parse(before[table])[0], id: undefined });
    }
    check(!(await db.from("ai_days").select()).data?.length, `${who} read the app's AI total`);
    for (const [table, row] of [["settings", { name: "ai", value: "off" }], ["offer_checks", { slot: "2020-01-01T00:00:00Z" }]]) check(Boolean((await db.from(table).upsert(row)).error), `${who} wrote to ${table}`);
    check(Boolean((await db.rpc("start_offer_check")).error), `${who} started an offer check`);
    for (const [name, args] of [["submit_story", { for_experience: experience.id, content: { stages: [], themes: ["B"], advice: null, applicationRoute: null, assessmentFormat: null } }],
      ["withdraw_story", { for_experience: experience.id }], ["review_story", { version: version.id, approve: true, reason: null }], ["review_company", { company: "atlas-labs", approved_name: "changed" }], ["review_offer", { offer: job.id, approve: true, why: null }], ["review_event", { event: event.id, facts: { title: "Private event" }, why: null }],
      ["review_question", { post: question.id, approve: true }], ["withdraw_question", { post: question.id }], ["report_question", { post: question.id, why: "x" }], ["send_question", { company: "atlas-labs", content: "An answer from someone else", answers: question.id }],
      ["disconnect_intra", { owner_id: a.id }], ["import_intra_projects", { owner_id: a.id, provider_id: "x", provider_login: "x", project_rows: [] }]]) await db.rpc(name, args);
    check(!(await db.rpc("companies_to_review")).data?.length, `${who} listed companies to review`);
    check(!(await db.rpc("offers_to_review")).data?.length, `${who} listed offers to review`);
    check(!(await db.rpc("events_to_review")).data?.length, `${who} listed events to review`);
    check(!(await db.rpc("questions_to_review")).data?.length, `${who} listed questions to review`);
    for (const name of ["company_people", "company_board", "missed_skills"]) { const { data, error } = await db.rpc(name, { company: "atlas-labs" }); check(who === "signed out" ? error : !error && !data.length, `${who}: unexpected answer from ${name}`); }
    if (who === "signed out") check(Boolean((await db.rpc("career_placements", { company_ids: ["atlas-labs"], requested_field: "backend" })).error), "signed out reached the counts");
    if (who === "signed out") check(Boolean((await db.rpc("hired_skills", { company: "atlas-labs" })).error), "signed out reached the skills of hired students");
    if (who === "signed out") check(Boolean((await db.rpc("work_history", { company: "atlas-labs" })).error), "signed out reached the work history");
  }
  for (const [table, [where]] of Object.entries(records)) // no change, no delete, and no copy written into A's account
    check(JSON.stringify(await must(admin.from(table).select().match(where))) === before[table], `${table}: A's record was changed`);
  for (const table of tables.filter((t) => spec.definitions[t].properties?.user_id)) {
    const [{ count: ofA }, { count: ofB }] = await Promise.all([a, b].map(({ id }) => admin.from(table).select("*", { count: "exact", head: true }).eq("user_id", id)));
    check(ofA === 1, `${table}: A has ${ofA} records, expected 1`);
    check(!ofB || table === "profiles", `${table}: B got ${ofB} records from A's data`);
  }
  check((await must(admin.from("companies").select("name").eq("id", "atlas-labs").single())).name === "Atlas Labs", "a student renamed a company");
  console.log(failures.length ? `FAILED\n- ${failures.join("\n- ")}` : `Passed: ${Object.keys(records).length} private tables, as the wrong student and signed out. ${tables.length} tables in the API, all covered.`);
} finally {
  for (const id of users) await admin.auth.admin.deleteUser(id);
  await admin.from("usage_counts").delete().eq("what", `test ${run}`);
  await admin.from("collected_stories").delete().eq("url", `https://example.com/${run}`);
  await admin.from("events").delete().eq("url", `https://example.com/${run}`);
  await admin.from("jobs").delete().eq("source_id", source);
  await admin.from("sources").delete().eq("id", source);
}
if (failures.length) process.exitCode = 1;
