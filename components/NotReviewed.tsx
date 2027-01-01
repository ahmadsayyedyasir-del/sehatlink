"use client";

import { CLINICALLY_REVIEWED } from "@/lib/triage/signs";
import { useDictionary } from "./LanguageProvider";

export function NotReviewed() {
  const t = useDictionary().symptoms;
  return CLINICALLY_REVIEWED ? null : <p className="mt-4 text-muted">{t.notReviewed}</p>;
}
