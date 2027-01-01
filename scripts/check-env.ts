// Checks the shape of the values in .env.local. It must never print a value:
// the output may be pasted into a chat or a ticket.
import { existsSync } from "node:fs";

const checks: Record<string, (value: string) => boolean> = {
  NEXT_PUBLIC_SUPABASE_URL: (value) =>
    /^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/.test(value),
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: (value) => /^sb_publishable_\S+$/.test(value),
  SUPABASE_SECRET_KEY: (value) => /^sb_secret_\S+$/.test(value),
  DEMO_USER_PASSWORD: (value) => value.length >= 10,
};

if (existsSync(".env.local")) {
  process.loadEnvFile(".env.local");
}

for (const [name, isValid] of Object.entries(checks)) {
  const value = process.env[name] ?? "";
  const status = value === "" ? "MISSING" : isValid(value) ? "OK" : "WRONG FORMAT";
  if (status !== "OK") {
    process.exitCode = 1;
  }
  console.log(`${name}: ${status}`);
}
