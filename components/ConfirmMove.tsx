"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { postJson } from "@/lib/api/client";
import type { ErrorCode } from "@/lib/api/errors";
import { Alert } from "./Alert";
import { Button } from "./Button";
import { useDictionary } from "./LanguageProvider";

// Only after these is it certain that nothing moved. A lost answer leaves that unknown.
const REFUSED: ErrorCode[] = ["SLOT_TAKEN", "SLOT_IN_PAST", "TIME_OVERLAP"];

export function ConfirmMove({ visitId, slotId, backPath }: { visitId: string; slotId: string; backPath: string }) {
  const t = useDictionary().booking;
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<ErrorCode>();

  async function confirm() {
    setBusy(true);
    setError(undefined);
    const result = await postJson(`/api/v1/appointments/${visitId}/reschedule`, { slotId });
    // The button stays disabled while the next page loads.
    if (!result.error) return router.push(`/patient/appointments?moved=${visitId}`);
    // This time is gone, so go back to the free times, which are read again.
    if (result.error === "SLOT_TAKEN" || result.error === "SLOT_IN_PAST") {
      return router.replace(`${backPath}&error=${result.error}`);
    }
    setError(result.error);
    setBusy(false);
    // The visit or the doctor changed meanwhile: the page then says it cannot be moved.
    if (result.error === "NOT_RESCHEDULABLE" || result.error === "NOT_FOUND") router.refresh();
  }

  return (
    <div className="flex flex-col gap-2">
      {error && (
        <Alert>
          {t.errors[error]} {REFUSED.includes(error) && t.oldKept}
        </Alert>
      )}
      <Button onClick={confirm} disabled={busy}>
        {t.confirmChange}
      </Button>
    </div>
  );
}
