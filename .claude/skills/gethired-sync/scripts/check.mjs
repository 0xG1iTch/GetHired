// Read-only sync report: git vs origin, and TASKS.md vs docs/team-map.html. Exits 1 when the plan copies differ.
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";

const run = (cmd, ...args) => {
  try {
    return { ok: true, out: execFileSync(cmd, args, { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim() };
  } catch (e) {
    return { ok: false, out: String(e.stdout ?? "").trim(), err: String(e.stderr || e.message).trim() };
  }
};
const show = (title, r) => console.log(`\n${title}\n${r.ok ? r.out || "none" : `could not check: ${r.err.split("\n")[0]}`}`);

const root = run("git", "rev-parse", "--show-toplevel").out;
process.chdir(root);
const fetched = run("git", "fetch", "--prune", "origin");
if (!fetched.ok) console.log(`Fetch failed, the git part below may be old: ${fetched.err.split("\n")[0]}`);
show("Incoming from origin/main", run("git", "log", "--format=%h %an: %s", "HEAD..origin/main"));
show("Only on this branch", run("git", "log", "--format=%h %an: %s", "origin/main..HEAD"));
show("Plan files changed on origin/main", run("git", "diff", "--stat", "HEAD...origin/main", "--", "*.md", "lib/contracts.ts", "docs"));
const merge = run("git", "merge-tree", "--write-tree", "--name-only", "--no-messages", "HEAD", "origin/main");
console.log(`\nMerge with origin/main\n${merge.ok ? "clean" : merge.out ? `conflicts:\n${merge.out.split("\n").slice(1).join("\n")}` : `could not check: ${merge.err}`}`);
show("Open pull requests", run("gh", "pr", "list", "--json", "number,title,headRefName", "--template", '{{range .}}#{{.number}} {{.title}} ({{.headRefName}}){{"\\n"}}{{end}}'));

const md = readFileSync("TASKS.md", "utf8");
const html = readFileSync("docs/team-map.html", "utf8");
const letter = { Mohamed: "M", Aymane: "Y", All: "T" };
const tasks = new Map();
// The owner is on the task line (S tasks) or in the "### Name: lane" heading above it. Codes don't show the owner.
let lane = "All";
for (const [, head, id, owner] of md.matchAll(/^### (\w+)|^- \[[ x]\] \*\*([SAMYT]\d+)(?: · (\w+))?\*\*/gm)) {
  if (head) lane = head;
  else tasks.set(id, letter[owner ?? lane] ?? "T");
}
const map = new Map([...html.matchAll(/^\['([YMAT])',\d,'(\w\d+)'/gm)].map((m) => [m[2], m[1]]));
const order = new Set((md.split("## Order of work")[1] ?? "").split("| Feature |")[0].match(/\b[SAMYT]\d+\b/g));

const problems = [];
if (!tasks.size) problems.push("no tasks found in TASKS.md, its format changed");
for (const id of new Set([...tasks.keys(), ...map.keys(), ...order])) {
  if (!tasks.has(id)) problems.push(`${id}: missing from the TASKS.md task list`);
  if (!map.has(id)) problems.push(`${id}: missing from the team map`);
  if (!order.has(id)) problems.push(`${id}: missing from the order table`);
  if (tasks.has(id) && map.has(id) && tasks.get(id) !== map.get(id)) problems.push(`${id}: owner differs between TASKS.md and the map`);
}
console.log(`\nPlan copies (${tasks.size} tasks)\n${problems.join("\n") || "TASKS.md and the map agree"}`);
console.log(`\nFinished: ${[...md.matchAll(/^- \[x\] \*\*(\w\d+)/gm)].map((m) => m[1]).join(", ") || "none"}\nTrello is not checked here: compare the board by task ID.`);
process.exitCode = problems.length ? 1 : 0;
