"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import type { Area } from "@/lib/doctors/values";
import { formatNear, NEAR_COOKIE, NEAR_SECONDS } from "@/lib/ranking/location";
import type { Point } from "@/lib/ranking/score";
import { Alert } from "./Alert";
import { Button } from "./Button";
import { Card } from "./Card";
import { useDictionary } from "./LanguageProvider";
import { Select } from "./Select";

const store = (value: string, seconds: number) => {
  document.cookie = `${NEAR_COOKIE}=${value}; Path=/; Max-Age=${seconds}; SameSite=Lax`;
};

/** "Where are you?": the browser's location or an area. Only the rounded value is kept. */
export function NearControl({ centres, isSet }: { centres: { area: Area; centre: Point }[]; isSet: boolean }) {
  const t = useDictionary().doctors;
  const router = useRouter();
  const [finding, setFinding] = useState(false);
  const [failed, setFailed] = useState(false);
  const areaList = useRef<HTMLDivElement>(null);

  function use(point: Point) {
    store(formatNear(point), NEAR_SECONDS);
    setFailed(false);
    router.refresh();
  }

  function fail() {
    setFinding(false);
    setFailed(true);
    areaList.current?.querySelector("select")?.focus();
  }

  function locate() {
    if (!navigator.geolocation) return fail();
    setFinding(true);
    setFailed(false);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setFinding(false);
        use(coords);
      },
      fail,
      { timeout: 10_000 },
    );
  }

  return (
    <Card className="mt-4">
      <h2 className="text-lg font-semibold">{t.whereTitle}</h2>
      <p className="mt-1 text-muted">{t.whereHint}</p>
      {isSet && (
        <p role="status" className="mt-2 font-medium text-primary">
          {t.locationSet}
        </p>
      )}
      {failed && (
        <div className="mt-2">
          <Alert>{t.locationFailed}</Alert>
        </div>
      )}
      <div ref={areaList} className="mt-2 grid items-end gap-4 sm:grid-cols-2">
        <Button type="button" variant="secondary" onClick={locate} disabled={finding}>
          {finding ? t.finding : t.useLocation}
        </Button>
        <Select
          label={t.pickArea}
          value=""
          onChange={(event) => {
            const found = centres.find(({ area }) => area === event.target.value);
            if (found) use(found.centre);
          }}
          options={[
            { value: "", label: t.chooseArea },
            ...centres.map(({ area }) => ({ value: area, label: t.areas[area] })),
          ]}
        />
      </div>
      {isSet && (
        <Button
          type="button"
          variant="secondary"
          className="mt-4"
          onClick={() => {
            store("", 0);
            router.refresh();
          }}
        >
          {t.clearLocation}
        </Button>
      )}
    </Card>
  );
}
