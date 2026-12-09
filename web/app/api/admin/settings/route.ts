// GET /api/admin/settings — order window, capacities, and how full every branch / day / time is.
// PUT /api/admin/settings — save them.
import { z } from "zod";
import { db } from "@/lib/server/db";
import { guard } from "@/lib/server/admin";
import { build } from "@/lib/availability";
import { getRaw } from "@/lib/server/availability";
import { isBranch } from "@/lib/catalog";

export async function GET(req: Request) {
  const g = await guard(req);
  if ("res" in g) return g.res;
  try {
    const raw = await getRaw();
    return Response.json({ settings: raw.settings, branch_capacity: raw.branch_capacity, grid: build(raw, {}) }, { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 500 });
  }
}

const Body = z.object({
  orders_open: z.boolean(),
  close_at: z.string().datetime({ offset: true }).nullable(),
  slot_lead_minutes: z.number().int().min(0).max(10080),
  slot_capacity: z.number().int().min(1).max(100000).nullable(),
  pending_hold_minutes: z.number().int().min(5).max(1440),
  pickup_year: z.number().int().min(2024).max(2100),
  festive: z.boolean(),
  branch_capacity: z.record(z.string(), z.number().int().min(0).max(100000).nullable()),
});

export async function PUT(req: Request) {
  const g = await guard(req);
  if ("res" in g) return g.res;
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Утга буруу байна: " + (parsed.error.issues[0]?.path.join(".") || "") }, { status: 400 });
  const { branch_capacity, ...settings } = parsed.data;
  const sb = db();

  const { error } = await sb.from("shop_settings").update({ ...settings, updated_at: new Date().toISOString(), updated_by: g.email }).eq("id", true);
  if (error) return Response.json({ error: "Хадгалж чадсангүй: " + error.message }, { status: 500 });

  const set = Object.entries(branch_capacity).filter(([b, v]) => isBranch(b) && v != null).map(([branch_id, capacity]) => ({ branch_id, capacity: capacity! }));
  const clear = Object.entries(branch_capacity).filter(([b, v]) => isBranch(b) && v == null).map(([b]) => b);
  if (set.length) {
    const r = await sb.from("branch_capacity").upsert(set);
    if (r.error) return Response.json({ error: "Салбарын багтаамж: " + r.error.message }, { status: 500 });
  }
  if (clear.length) {
    const r = await sb.from("branch_capacity").delete().in("branch_id", clear);
    if (r.error) return Response.json({ error: "Салбарын багтаамж: " + r.error.message }, { status: 500 });
  }
  return Response.json({ ok: true });
}
