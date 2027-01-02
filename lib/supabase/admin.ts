// The server key passes every access rule. Use it only for what a user must not be able
// to do directly: saving a symptom check, so that nobody can forge a result.
import "server-only";
import { createClient } from "@supabase/supabase-js";
import { publicSupabaseEnv } from "./env";
import { limitedFetch } from "./fetch";

export function createAdminClient() {
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!key) throw new Error("Supabase settings are missing in .env.local");
  return createClient(publicSupabaseEnv().url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { fetch: limitedFetch },
  });
}
