// Server-side clients for scripts and database test setup. Never import from app code.
import { existsSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";

if (existsSync(".env.local")) {
  process.loadEnvFile(".env.local");
}

export function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    // The name only: a value must never reach the output.
    throw new Error(`${name} is missing in .env.local`);
  }
  return value;
}

const options = { auth: { persistSession: false, autoRefreshToken: false } };

export function createAdminClient() {
  return createClient(requireEnv("NEXT_PUBLIC_SUPABASE_URL"), requireEnv("SUPABASE_SECRET_KEY"), options);
}

export function createPublicClient() {
  return createClient(
    requireEnv("NEXT_PUBLIC_SUPABASE_URL"),
    requireEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY"),
    options,
  );
}

/** Throws on a database error, so setup never continues with half its rows. */
export function check<T extends { error: { message: string } | null }>(result: T, step: string): T {
  if (result.error) {
    throw new Error(`${step}: ${result.error.message}`);
  }
  return result;
}
