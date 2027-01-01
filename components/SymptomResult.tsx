"use client";

import Link from "next/link";
import { nameOf, type Language } from "@/lib/i18n";
import type { CheckResult } from "@/lib/triage/check";
import { withCheck } from "@/lib/validation/booking";
import { Button, buttonClass } from "./Button";
import { Card } from "./Card";
import { useDictionary, useLanguage } from "./LanguageProvider";
import { NotReviewed } from "./NotReviewed";

export type SpecialtyName = { id: string; nameEn: string; nameUr: string };

function name(id: string, specialties: SpecialtyName[], language: Language) {
  const found = specialties.find((specialty) => specialty.id === id);
  return found ? nameOf(language, found) : id;
}

/** For suggestion, unclear and unsupported. Alerts have their own screen. */
export function SymptomResult({
  result,
  specialties,
  onRestart,
  offerSignIn,
}: {
  result: CheckResult;
  specialties: SpecialtyName[];
  onRestart: () => void;
  offerSignIn: boolean;
}) {
  const { symptoms: t, common } = useDictionary();
  const language = useLanguage();
  const chapters: Record<string, string> = t.chapters;
  const unsupported = result.kind === "unsupported";

  return (
    <div role="status">
      <h1 className="text-2xl font-semibold">{unsupported ? t.unsupportedTitle : t.resultTitle}</h1>
      {unsupported && <p className="mt-2">{t.unsupportedText}</p>}
      {result.kind === "unclear" &&
        (result.specialties.length > 0 ? (
          <p className="mt-2 font-medium">{t.unclearText}</p>
        ) : (
          // The sentence model did not answer.
          <p className="mt-2 font-medium">{t.errors.failed}</p>
        ))}

      {result.urgency && (
        <p
          className={`mt-4 rounded-xl border bg-white px-4 py-3 font-semibold ${
            result.urgency === "soon" ? "border-soon text-soon" : "border-line"
          }`}
        >
          {t.urgencyTitle}: {result.urgency === "soon" ? t.soon : t.routine}
        </p>
      )}

      <ol className="mt-4 flex flex-col gap-4">
        {result.specialties.map((specialty, i) => (
          <li key={specialty.id}>
            <Card>
              <h2 className="text-lg font-semibold">{name(specialty.id, specialties, language)}</h2>
              <p className="mt-1 text-muted">
                {t.chapterTitle}: {chapters[specialty.icd10Chapter]}{" "}
                <bdi dir="ltr" className="whitespace-nowrap">
                  ({specialty.icd10Chapter})
                </bdi>
              </p>
              <Link
                href={withCheck(`/doctors?specialty=${specialty.id}`, result.checkId ?? undefined)}
                className={`mt-2 ${buttonClass(i === 0 ? "primary" : "secondary")}`}
              >
                {t.seeDoctors}
              </Link>
            </Card>
          </li>
        ))}
      </ol>

      <p className="mt-4 font-medium">{common.guidanceNotice}</p>
      <p className="mt-1">{t.worse}</p>
      <p className="mt-1">{t.helpLine}</p>
      {result.checkId && <p className="mt-1 text-primary">{t.saved}</p>}
      {offerSignIn && (
        <div className="mt-2">
          <p className="text-muted">{t.heldNote}</p>
          <Link href="/sign-in?next=%2Fsymptom-check" className={`mt-2 ${buttonClass("secondary")}`}>
            {t.signInToSave}
          </Link>
        </div>
      )}
      <NotReviewed />
      <Button variant="secondary" className="mt-4" onClick={onRestart}>
        {t.startAgain}
      </Button>
    </div>
  );
}
