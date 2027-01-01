import "server-only";
import { cookies } from "next/headers";
import { dictionaries, LANGUAGE_COOKIE, parseLanguage } from "./index";

export async function getI18n() {
  const language = parseLanguage((await cookies()).get(LANGUAGE_COOKIE)?.value);
  return { language, t: dictionaries[language] };
}
