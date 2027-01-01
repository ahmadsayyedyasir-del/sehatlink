"use client";

import { EMERGENCY_NUMBERS } from "@/lib/triage/signs";
import { Button, buttonClass } from "./Button";
import { Card } from "./Card";
import { useDictionary } from "./LanguageProvider";
import { NotReviewed } from "./NotReviewed";

/** The only thing an emergency or self-harm result shows: no doctors and no booking. */
export function EmergencyAdvice({ crisis = false, onRestart }: { crisis?: boolean; onRestart: () => void }) {
  const t = useDictionary().symptoms;
  return (
    <Card className="border-2 border-danger">
      <div role="alert">
        <h1 className="text-2xl font-semibold text-danger">{crisis ? t.crisisTitle : t.emergencyTitle}</h1>
        <p className="mt-2 text-lg">{crisis ? t.crisisText : t.emergencyText}</p>
      </div>
      <div className="mt-4 flex flex-col gap-2 sm:flex-row">
        <a href={`tel:${EMERGENCY_NUMBERS.rescue}`} className={`${buttonClass()} bg-danger!`}>
          {t.rescue}
        </a>
        <a href={`tel:${EMERGENCY_NUMBERS.edhi}`} className={`${buttonClass()} bg-danger!`}>
          {t.edhi}
        </a>
      </div>
      <NotReviewed />
      <Button variant="secondary" className="mt-4" onClick={onRestart}>
        {t.startAgain}
      </Button>
    </Card>
  );
}
