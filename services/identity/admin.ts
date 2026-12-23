// Privileged imports only. Every entry point must verify the session before calling this.
import { createClient } from "@supabase/supabase-js";
import { getServerEnv } from "@/lib/env";
import { AppError } from "@/lib/contracts";
export function importClient() {
  const env = getServerEnv();
  if (!env.SUPABASE_URL || !env.SUPABASE_SECRET_KEY) throw new AppError("provider-unavailable", "Project imports are not configured yet.");
  return createClient(env.SUPABASE_URL, env.SUPABASE_SECRET_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { fetch: (input, init) => fetch(input, { ...init, cache: "no-store" }) },
  });
}
