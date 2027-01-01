"use client";

import { EMERGENCY_NUMBERS } from "@/lib/triage/signs";
import { buttonClass } from "./Button";
import { Card } from "./Card";
import { useDictionary } from "./LanguageProvider";

/** The self-harm message above a normal result, when the second safety layer is unsure. */
export function SupportMessage() {
  const t = useDictionary().symptoms;
  return (
    <Card className="mb-4 border-2 border-danger">
      <div role="alert">
        <h2 className="text-xl font-semibold text-danger">{t.crisisTitle}</h2>
        <p className="mt-2">{t.crisisText}</p>
      </div>
      <div className="mt-4 flex flex-col gap-2 sm:flex-row">
        <a href={`tel:${EMERGENCY_NUMBERS.rescue}`} className={`${buttonClass()} bg-danger!`}>
          {t.rescue}
        </a>
        <a href={`tel:${EMERGENCY_NUMBERS.edhi}`} className={`${buttonClass()} bg-danger!`}>
          {t.edhi}
        </a>
      </div>
    </Card>
  );
}
