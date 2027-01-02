// For client components.
import { errorStatus, type ErrorCode } from "./errors";

export async function sendJson<T>(
  method: "POST" | "PUT" | "PATCH" | "DELETE",
  path: string,
  body?: unknown,
): Promise<{ data: T; error?: never } | { data?: never; error: ErrorCode }> {
  try {
    const response = await fetch(path, {
      method,
      headers: { "content-type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const result = await response.json();
    if (response.ok) return { data: result.data as T };
    const code = result.error?.code;
    return { error: Object.hasOwn(errorStatus, code) ? (code as ErrorCode) : "UNEXPECTED" };
  } catch {
    return { error: "UNEXPECTED" };
  }
}

export const postJson = <T>(path: string, body?: unknown) => sendJson<T>("POST", path, body);
