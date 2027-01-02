import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { publicSupabaseEnv } from "./env";
import { limitedFetch } from "./fetch";

/** A client that acts as the signed-in user, so the database rules apply. One per request. */
export async function createClient() {
  const store = await cookies();
  const { url, key } = publicSupabaseEnv();
  return createServerClient(url, key, {
    global: { fetch: limitedFetch },
    cookies: {
      getAll: () => store.getAll(),
      setAll: (list) => {
        try {
          for (const { name, value, options } of list) store.set(name, value, options);
        } catch {
          // A page may not set cookies. proxy.ts refreshes the session for it.
        }
      },
    },
  });
}
