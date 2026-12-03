// PATCH /api/admin/orders/:id { handed: boolean } — mark a paid order as handed to the customer (or undo).
import { z } from "zod";
import { db } from "@/lib/server/db";
import { guard } from "@/lib/server/admin";

const Body = z.object({ handed: z.boolean() });
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function PATCH(req: Request, ctx: RouteContext<"/api/admin/orders/[id]">) {
  const g = await guard(req);
  if ("res" in g) return g.res;
  const { id } = await ctx.params;
  if (!UUID.test(id)) return Response.json({ error: "Олдсонгүй" }, { status: 404 });
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Хүсэлт буруу байна" }, { status: 400 });

  const { data, error } = await db()
    .from("orders")
    .update(parsed.data.handed ? { handed_at: new Date().toISOString(), handed_by: g.email } : { handed_at: null, handed_by: null })
    .eq("id", id)
    .eq("status", "paid") // only paid orders are handed out
    .select("id, handed_at, handed_by")
    .maybeSingle();
  if (error) return Response.json({ error: "Хадгалж чадсангүй: " + error.message }, { status: 500 });
  if (!data) return Response.json({ error: "Төлөгдсөн захиалга олдсонгүй" }, { status: 404 });
  return Response.json({ order: data });
}
