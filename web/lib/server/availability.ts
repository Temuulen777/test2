import "server-only";
import { pocketReady } from "./pocket";
import { build, type Availability, type Raw } from "@/lib/availability";
import { db } from "./db";
import { env } from "./env";

export async function getAvailability(): Promise<Availability> {
  if (!env("SUPABASE_URL") || !env("SUPABASE_SERVICE_ROLE_KEY")) {
    return { open: true, closeAt: null, slots: {}, cakesLeft: {}, branches: {} }; // local work without keys: no limits
  }
  const sb = db();
  const [a, c] = await Promise.all([
    sb.rpc("availability"),
    sb.from("cakes").select("id, stock"),
  ]);
  if (a.error) throw new Error("availability: " + a.error.message);
  if (c.error) throw new Error("cakes stock: " + c.error.message);
  const stock = Object.fromEntries((c.data as { id: number; stock: number | null }[]).map((r) => [String(r.id), r.stock]));
  return { ...build(a.data as Raw, stock), pocket: pocketReady() };
}

export async function getRaw(): Promise<Raw> {
  const { data, error } = await db().rpc("availability");
  if (error) throw new Error("availability: " + error.message);
  return data as Raw;
}
