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
  // getUser asks the auth server, so a forged cookie is not believed.
  const { data, error } = await supabase.auth.getUser();
  if (isAuthRetryableFetchError(error)) throw new Error("Sign-in service unavailable");
  if (!data.user) return null;

  const profile = await supabase
    .from("profiles")
    .select("role, full_name")
    .eq("id", data.user.id)
    .single();
  if (profile.error) throw new Error("Profile could not be read");

  return { id: data.user.id, role: profile.data.role as Role, fullName: profile.data.full_name };
});

/** For pages: signed-out visitors go to sign-in, other roles to their own page. */
export async function requireRole(role: Role, returnTo = homePath(role)): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect(`/sign-in?next=${encodeURIComponent(returnTo)}`);
  if (user.role !== role) redirect(homePath(user.role));
  return user;
}
