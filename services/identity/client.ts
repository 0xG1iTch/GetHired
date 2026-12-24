// Mohamed — A1, ARCH-19/20: request-local clients, verified users, caller-scoped RLS.
// Kept in the identity module so Aymane's lib/supabase/ stays untouched.
import { createServerClient, type CookieMethodsServer } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { AppError } from "@/lib/contracts";
import { getServerEnv } from "@/lib/env";
import { heldSession, type Held } from "./held";

export function createSessionClient(cookieAdapter: CookieMethodsServer) {
  const env = getServerEnv();
  if (!env.SUPABASE_URL || !env.SUPABASE_PUBLISHABLE_KEY) {
    throw new AppError("provider-unavailable", "Sign-in is not configured yet.");
  }
  return createServerClient(env.SUPABASE_URL, env.SUPABASE_PUBLISHABLE_KEY, {
    cookies: cookieAdapter,
    cookieOptions: {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      secure: env.APP_URL?.startsWith("https://") ?? true,
    },
    global: { fetch: (input, init) => fetch(input, { ...init, cache: "no-store" }) },
  });
}

/** The person behind a token, checked with the auth server, or null. */
export async function sessionOf(token: string): Promise<Held | null> {
  const env = getServerEnv();
  if (!env.SUPABASE_URL || !env.SUPABASE_PUBLISHABLE_KEY) return null;
  const client = createClient(env.SUPABASE_URL, env.SUPABASE_PUBLISHABLE_KEY, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    global: { headers: { Authorization: `Bearer ${token}` }, fetch: (input, init) => fetch(input, { ...init, cache: "no-store" }) } }) as unknown as Held["client"];
  const { data, error } = await client.auth.getUser(token);
  return error || !data.user ? null : { client, user: data.user };
}

export async function getSessionClient() {
  const now = heldSession();
  if (now) return now.client;
  const jar = await cookies();
  return createSessionClient({
    getAll: () => jar.getAll(),
    setAll: (values) => {
      // Server Components cannot write cookies. proxy.ts refreshes them before rendering.
      try {
        values.forEach(({ name, value, options }) => jar.set(name, value, options));
      } catch { /* Read-only render; route handlers use an explicit writable adapter. */ }
    },
  });
}
