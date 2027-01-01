import "server-only";
import { createClient } from "@/lib/supabase/server";

/** True when the database answers a small public read. */
export async function isDatabaseUp(): Promise<boolean> {
  try {
    const supabase = await createClient();
    const { error } = await supabase
      .from("specialties")
      .select("id")
      .limit(1)
      .abortSignal(AbortSignal.timeout(5000));
    return !error;
  } catch {
    return false;
  }
}
