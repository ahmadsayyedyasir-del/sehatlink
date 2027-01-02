"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { sendJson } from "@/lib/api/client";
import type { ErrorCode } from "@/lib/api/errors";
import type { ReviewStatus } from "@/lib/validation/admin";
import { Alert } from "./Alert";
import { Button } from "./Button";
import { useDictionary } from "./LanguageProvider";

/** Approve and reject, each with a confirm step. Only a change of status is offered. */
export function DoctorReview({
  doctorId,
  status,
  hasLicence,
}: {
  doctorId: string;
  status: "pending" | ReviewStatus;
  hasLicence: boolean;
}) {
  const dictionary = useDictionary();
  const t = dictionary.admin;
  const router = useRouter();
  const [asking, setAsking] = useState<ReviewStatus>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<ErrorCode>();

  async function change(next: ReviewStatus) {
    setBusy(true);
    setError(undefined);
    const result = await sendJson("PATCH", `/api/v1/admin/doctors/${doctorId}`, { status: next });
    if (result.error) {
      setError(result.error);
      setBusy(false);
      setAsking(undefined);
    }
    router.refresh();
  }

  return (
    <div className="mt-3 flex flex-col gap-2">
      {error && <Alert>{dictionary.booking.errors[error]}</Alert>}
      {asking ? (
        <>
          <p>{asking === "approved" ? t.approveQuestion : t.rejectQuestion}</p>
          {asking === "approved" && !hasLicence && <p className="font-medium text-soon">{t.licenceMissing}</p>}
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => change(asking)} disabled={busy}>
              {asking === "approved" ? t.approveYes : t.rejectYes}
            </Button>
            <Button variant="secondary" onClick={() => setAsking(undefined)} disabled={busy}>
              {t.keep}
            </Button>
          </div>
        </>
      ) : (
        <div className="flex flex-wrap gap-2">
          {status !== "approved" && <Button onClick={() => setAsking("approved")}>{t.approve}</Button>}
          {status !== "rejected" && (
            <Button variant="secondary" onClick={() => setAsking("rejected")}>
              {t.reject}
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
