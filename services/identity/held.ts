// Who is calling, for a request that signed in with a token instead of cookies: the admin MCP (app/mcp/route.ts).
import { AsyncLocalStorage } from "node:async_hooks";
import type { User } from "@supabase/supabase-js";
import type { createSessionClient } from "./client";

export type Held = { client: ReturnType<typeof createSessionClient>; user: User };
const held = new AsyncLocalStorage<Held>();
/** Everything `run` starts belongs to this person, and the database's row rules apply to them exactly as in the browser. */
export const actAs = <T,>(session: Held, run: () => Promise<T>): Promise<T> => held.run(session, run);
export const heldSession = () => held.getStore();
