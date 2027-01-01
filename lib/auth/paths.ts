export type Role = "patient" | "doctor" | "admin";

export function homePath(role: Role): string {
  return `/${role}`;
}

const BASE = "http://app.invalid";

/** A path inside this app, or null. Anything that could lead to another site is refused. */
export function safeReturnPath(value: unknown): string | null {
  if (typeof value !== "string" || value.length > 500) return null;
  // Browsers read "\" as "/" and drop control characters, which can turn a path into a host.
  if (!value.startsWith("/") || /[\\\u0000-\u001f\u007f]/.test(value)) return null;

  const url = new URL(value, BASE);
  const path = url.pathname + url.search + url.hash;
  // "/a/..//host" becomes "//host" after it is resolved, so check the result too.
  return url.origin === BASE && !path.startsWith("//") ? path : null;
}
