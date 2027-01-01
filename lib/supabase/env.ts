// These two values are public. Next.js inlines them only when they are read by name.
export function publicSupabaseEnv() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) {
    throw new Error("Supabase settings are missing in .env.local");
  }
  return { url, key };
}
