"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { sendJson } from "@/lib/api/client";
import type { ErrorCode } from "@/lib/api/errors";
import { fill } from "@/lib/i18n";
import { Alert } from "./Alert";
import { Button } from "./Button";
import { useDictionary } from "./LanguageProvider";

const STARS = [1, 2, 3, 4, 5];

/** Radio buttons drawn as stars. Saved with a button, so arrow keys can move without saving. */
export function StarRating({ visitId, saved }: { visitId: string; saved: number | null }) {
  const t = useDictionary().booking;
  const router = useRouter();
  const [chosen, setChosen] = useState(saved);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<ErrorCode>();

  async function save(event: React.FormEvent) {
    event.preventDefault();
    if (chosen === null) return;
    setBusy(true);
    setError(undefined);
    const result = await sendJson("PUT", `/api/v1/appointments/${visitId}/rating`, { stars: chosen });
    setBusy(false);
    if (result.error) return setError(result.error);
    setDone(true);
    router.refresh();
  }

  return (
    <form onSubmit={save} className="mt-3 flex flex-col items-start gap-2 border-t border-line pt-2">
      <fieldset>
        <legend className="font-semibold">{t.rateVisit}</legend>
        <div className="flex">
          {STARS.map((stars) => (
            <label key={stars} className="cursor-pointer">
              <input
                type="radio"
                name={`stars-${visitId}`}
                value={stars}
                checked={chosen === stars}
                onChange={() => {
                  setChosen(stars);
                  setDone(false);
                }}
                className="peer sr-only"
              />
              <span
                aria-hidden="true"
                className={`flex size-11 items-center justify-center rounded-lg text-3xl peer-focus-visible:outline-2 peer-focus-visible:outline-primary ${
                  chosen !== null && stars <= chosen ? "text-primary" : "text-muted"
                }`}
              >
                {chosen !== null && stars <= chosen ? "★" : "☆"}
              </span>
              <span className="sr-only">{stars === 1 ? t.starOne : fill(t.starMany, "count", stars)}</span>
            </label>
          ))}
        </div>
      </fieldset>
      {error && <Alert>{t.errors[error]}</Alert>}
      {done && <Alert tone="success">{t.ratingSaved}</Alert>}
      <Button type="submit" variant="secondary" disabled={busy || chosen === null}>
        {t.saveRating}
      </Button>
    </form>
  );
}
