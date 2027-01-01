"use client";

import { Button } from "./Button";
import { Card } from "./Card";
import { useDictionary } from "./LanguageProvider";

/** Offered after sign-in: save the check made while signed out. */
export function HeldCheck({
  text,
  busy,
  failure,
  onSave,
  onDiscard,
}: {
  text: string;
  busy: boolean;
  failure?: string;
  onSave: () => void;
  onDiscard: () => void;
}) {
  const t = useDictionary().symptoms;
  return (
    <Card className="mb-4 border-2 border-primary">
      <h2 className="text-lg font-semibold">{t.heldTitle}</h2>
      <p dir="auto" className="mt-2 break-words text-muted">
        {text}
      </p>
      {failure && (
        <p role="alert" className="mt-2 text-danger">
          {failure}
        </p>
      )}
      <div className="mt-4 flex flex-col gap-2 sm:flex-row">
        <Button onClick={onSave} disabled={busy}>
          {busy ? t.checking : t.saveHeld}
        </Button>
        <Button variant="secondary" onClick={onDiscard} disabled={busy}>
          {t.discardHeld}
        </Button>
      </div>
    </Card>
  );
}
