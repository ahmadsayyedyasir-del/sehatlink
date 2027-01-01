"use client";

import { useState } from "react";
import { signIds, type SignId } from "@/lib/triage/signs";
import { Button } from "./Button";
import { Card } from "./Card";
import { useDictionary } from "./LanguageProvider";
import { NotReviewed } from "./NotReviewed";

/** Answered in the browser only: nothing here is sent or saved. */
export function DangerSigns({ onEmergency, onNone }: { onEmergency: () => void; onNone: () => void }) {
  const t = useDictionary().symptoms;
  const [ticked, setTicked] = useState<SignId[]>([]);

  const toggle = (id: SignId) =>
    setTicked((list) => (list.includes(id) ? list.filter((item) => item !== id) : [...list, id]));

  return (
    <Card>
      <h1 className="text-2xl font-semibold">{t.dangerTitle}</h1>
      <p className="mt-2 text-muted">{t.dangerHint}</p>
      <ul className="mt-4 flex flex-col gap-2">
        {signIds.map((id) => (
          <li key={id}>
            <label className="flex min-h-11 items-center gap-3 rounded-lg border border-line px-3 py-2 has-checked:border-danger">
              <input
                type="checkbox"
                checked={ticked.includes(id)}
                onChange={() => toggle(id)}
                className="size-5 shrink-0 accent-danger"
              />
              <span>{t.signs[id]}</span>
            </label>
          </li>
        ))}
      </ul>
      <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
        {ticked.length > 0 ? (
          <Button className="bg-danger!" onClick={onEmergency}>
            {t.continueTicked}
          </Button>
        ) : (
          <Button onClick={onNone}>{t.none}</Button>
        )}
        <Button variant="secondary" onClick={onEmergency}>
          {t.notSure}
        </Button>
      </div>
      <NotReviewed />
    </Card>
  );
}
