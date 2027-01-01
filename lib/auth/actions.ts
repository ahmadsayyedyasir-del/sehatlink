"use server";

import type { AuthError as SupabaseAuthError } from "@supabase/supabase-js";
import { redirect } from "next/navigation";
import { getI18n } from "@/lib/i18n/server";
import { createClient } from "@/lib/supabase/server";
import {
  parseForm,
  signInSchema,
  signUpSchema,
  type AuthError,
  type FieldErrors,
} from "@/lib/validation/auth";
import { getCurrentUser } from "./current-user";
import { homePath, safeReturnPath } from "./paths";

export type FormState = {
  errors?: FieldErrors;
  formError?: AuthError;
  // Sent back so the form keeps them. The password is never sent back.
  values?: { fullName: string; email: string };
};

const text = (formData: FormData, name: string) => {
  const value = formData.get(name);
  return typeof value === "string" ? value : "";
};

const typed = (formData: FormData) => ({
  fullName: text(formData, "fullName"),
  email: text(formData, "email"),
});

function formError(error: SupabaseAuthError): AuthError {
  if (error.status === 429) return "tooManyAttempts";
  if (error.code === "invalid_credentials") return "wrongCredentials";
  if (error.code === "user_already_exists") return "emailInUse";
  if (error.code === "email_address_invalid") return "emailInvalid";
  return "failed";
}

async function goOn(formData: FormData): Promise<never> {
  const user = await getCurrentUser();
  if (!user) redirect("/sign-in");
  redirect(safeReturnPath(formData.get("next")) ?? homePath(user.role));
}

export async function signUp(_: FormState, formData: FormData): Promise<FormState> {
  const values = typed(formData);
  const { data, errors } = parseForm(signUpSchema, { ...values, password: text(formData, "password") });
  if (errors) return { errors, values };

  const { language } = await getI18n();
  const supabase = await createClient();
  // The database trigger makes every sign-up a patient.
  const { error } = await supabase.auth.signUp({
    email: data.email,
    password: data.password,
    options: { data: { full_name: data.fullName, preferred_language: language } },
  });
  if (error) return { formError: formError(error), values };

  return goOn(formData);
}

export async function signIn(_: FormState, formData: FormData): Promise<FormState> {
  const values = typed(formData);
  const { data, errors } = parseForm(signInSchema, { ...values, password: text(formData, "password") });
  if (errors) return { errors, values };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword(data);
  if (error) return { formError: formError(error), values };

  return goOn(formData);
}

export async function signOut() {
  const supabase = await createClient();
  // This device only: signing out here should not end the user's other sessions.
  await supabase.auth.signOut({ scope: "local" });
  redirect("/");
}
