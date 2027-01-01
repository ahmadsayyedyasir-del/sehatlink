"use server";

import { cookies } from "next/headers";
import { LANGUAGE_COOKIE, parseLanguage } from "./index";

export async function setLanguage(formData: FormData) {
  const language = parseLanguage(formData.get(LANGUAGE_COOKIE));
  (await cookies()).set(LANGUAGE_COOKIE, language, {
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
    sameSite: "lax",
  });
}
