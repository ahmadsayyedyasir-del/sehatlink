"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { ErrorCode } from "@/lib/api/errors";
import { postJson } from "@/lib/api/client";
import { Alert } from "./Alert";
import { AttachHeldCheck } from "./AttachHeldCheck";
import { Button } from "./Button";
import { useDictionary } from "./LanguageProvider";

export function ConfirmBooking({
  slotId,
  backPath,
  checkId,
}: {
  slotId: string;
  backPath: string;
  checkId?: string;
}) {
  const t = useDictionary().booking;
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<ErrorCode>();
  const [leaveOut, setLeaveOut] = useState(false);
  const [heldId, setHeldId] = useState<string>();
  const attached = checkId ?? heldId;

  async function confirm() {
    setBusy(true);
    setError(undefined);
    const result = await postJson<{ id: string }>("/api/v1/appointments", {
      slotId,
      symptomCheckId: leaveOut ? undefined : attached,
    });
    // The button stays disabled while the next page loads.
    if (result.data) return router.push(`/patient/appointments?booked=${result.data.id}`);
    // This time is gone, so go back to the free times, which are read again.
    if (result.error === "SLOT_TAKEN" || result.error === "SLOT_IN_PAST") {
      return router.replace(`${backPath}&error=${result.error}`);
    }
    setError(result.error);
    setBusy(false);
  }

  return (
    <div className="flex flex-col gap-2">
      {!checkId && <AttachHeldCheck onAttached={setHeldId} />}
      {attached && (
        <div>
          {!leaveOut && <p className="font-medium">{t.doctorSees}</p>}
          <label className="flex min-h-11 items-center gap-3">
            <input
              type="checkbox"
              checked={leaveOut}
              onChange={(event) => setLeaveOut(event.target.checked)}
              className="size-5 shrink-0 accent-primary"
            />
            <span>{t.leaveOut}</span>
          </label>
        </div>
      )}
      {error && <Alert>{t.errors[error]}</Alert>}
      <Button onClick={confirm} disabled={busy}>
        {t.confirm}
      </Button>
    </div>
  );
}
