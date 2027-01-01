import { z } from "zod";
import type { Dictionary } from "@/lib/i18n";

export type AuthError = keyof Dictionary["auth"]["errors"];
export type Field = "fullName" | "email" | "password";
export type FieldErrors = Partial<Record<Field, AuthError>>;

// Each message is a key in the dictionaries, so the form shows it in the current language.
const key = (error: AuthError) => error;

const email = z.string().trim().pipe(z.email(key("emailInvalid")));

export const signUpSchema = z.object({
  fullName: z.string().trim().min(1, key("fullNameRequired")).max(100, key("fullNameTooLong")),
  email,
  // 72 is the most the password hash reads.
  password: z.string().min(8, key("passwordTooShort")).max(72, key("passwordTooLong")),
});

export const signInSchema = z.object({
  email,
  password: z.string().min(1, key("passwordRequired")).max(72, key("passwordTooLong")),
});

export function parseForm<T>(
  schema: z.ZodType<T>,
  input: Record<string, unknown>,
): { data: T; errors?: never } | { data?: never; errors: FieldErrors } {
  const result = schema.safeParse(input);
  if (result.success) {
    return { data: result.data };
  }
  const errors: FieldErrors = {};
  for (const issue of result.error.issues) {
    errors[issue.path[0] as Field] ??= issue.message as AuthError;
  }
  return { errors };
}
