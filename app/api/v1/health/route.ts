import { isDatabaseUp } from "@/lib/health";

export async function GET() {
  if (await isDatabaseUp()) {
    return Response.json({ data: { app: "ok", database: "ok" } });
  }
  return Response.json(
    { error: { code: "DATABASE_UNAVAILABLE", message: "The database did not answer." } },
    { status: 500 },
  );
}
