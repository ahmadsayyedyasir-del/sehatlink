// The browser side of held.ts. A browser that blocks storage simply holds nothing.
import { HELD_KEY, readHeld, type Held } from "./held";

export function holdCheck(held: Omit<Held, "heldAt">) {
  try {
    sessionStorage.setItem(HELD_KEY, JSON.stringify({ ...held, heldAt: Date.now() }));
  } catch {}
}

export function dropHeldCheck() {
  try {
    sessionStorage.removeItem(HELD_KEY);
  } catch {}
}

/** The stored string while it is still fresh. An expired one is removed. */
export function heldRaw(): string | null {
  try {
    const raw = sessionStorage.getItem(HELD_KEY);
    if (readHeld(raw, Date.now())) return raw;
    sessionStorage.removeItem(HELD_KEY);
  } catch {}
  return null;
}
