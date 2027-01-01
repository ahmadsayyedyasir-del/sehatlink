import "server-only";
import { isAuthRetryableFetchError } from "@supabase/supabase-js";
import { redirect } from "next/navigation";
import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import { homePath, type Role } from "./paths";

export type CurrentUser = { id: string; role: Role; fullName: string };

/** The signed-in user, or null. Throws when the service does not answer. */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const supabase = await createClient();
  // The token is checked locally first, only to learn whose profile to read.
  const token = await supabase.auth.getClaims();
  if (isAuthRetryableFetchError(token.error)) throw new Error("Sign-in service unavailable");
  if (!token.data) return null;

  // getUser asks the auth server, so an ended session is not believed. Both calls run together.
  const [{ data, error }, profile] = await Promise.all([
    supabase.auth.getUser(),
    supabase.from("profiles").select("role, full_name").eq("id", token.data.claims.sub).maybeSingle(),
  ]);
  if (isAuthRetryableFetchError(error)) throw new Error("Sign-in service unavailable");
  if (!data.user) return null;
  if (profile.error || !profile.data) throw new Error("Profile could not be read");

  return { id: data.user.id, role: profile.data.role as Role, fullName: profile.data.full_name };
});

/** For pages: signed-out visitors go to sign-in, other roles to their own page. */
export async function requireRole(role: Role, returnTo = homePath(role)): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect(`/sign-in?next=${encodeURIComponent(returnTo)}`);
  if (user.role !== role) redirect(homePath(user.role));
  return user;
}
