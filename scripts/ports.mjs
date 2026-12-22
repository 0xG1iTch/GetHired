// Finds free ports, so nobody edits a port by hand.
//   node scripts/ports.mjs app   prints one free port, 3000 when possible
//   node scripts/ports.mjs db    prints the SUPABASE_*_PORT settings for the local database
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { createServer } from "node:net";

const canListen = (port, host) =>
  new Promise((resolve) => {
    const server = createServer();
    // A machine without IPv6 fails with another code: that doesn't make the port busy.
    server.once("error", (e) => resolve(e.code !== "EADDRINUSE" && e.code !== "EACCES"));
    server.listen({ port, host, exclusive: true }, () => server.close(() => resolve(true)));
  });

async function freePort(start, step) {
  for (let port = start; port < 65536; port += step) {
    if ((await canListen(port, "127.0.0.1")) && (await canListen(port, "0.0.0.0")) && (await canListen(port, "::"))) return port;
  }
  throw new Error(`No free port from ${start}`);
}

const DB_PORTS = {
  SUPABASE_DB_SHADOW_PORT: 54320,
  SUPABASE_API_PORT: 54321,
  SUPABASE_DB_PORT: 54322,
  SUPABASE_STUDIO_PORT: 54323,
  SUPABASE_LOCAL_SMTP_PORT: 54324,
  SUPABASE_ANALYTICS_PORT: 54327,
  SUPABASE_EDGE_RUNTIME_INSPECTOR_PORT: 8083,
};
const SAVED = ".ports";

async function dbPorts() {
  // While the database runs, its own ports look busy: reuse the ones it was started with.
  const running = execFileSync("docker", ["ps", "-q", "--filter", "name=^supabase_db_GetHired$"], { encoding: "utf8" }).trim();
  if (running && existsSync(SAVED)) return readFileSync(SAVED, "utf8");
  const ports = [];
  // Steps of 10 keep the moved ports from landing on each other.
  for (const [name, start] of Object.entries(DB_PORTS)) ports.push(`${name}=${running ? start : await freePort(start, 10)}`);
  writeFileSync(SAVED, ports.join("\n") + "\n");
  return ports.join("\n");
}

console.log(process.argv[2] === "db" ? await dbPorts() : await freePort(3000, 1));
