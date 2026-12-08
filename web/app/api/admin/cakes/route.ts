// GET  /api/admin/cakes — every cake, hidden ones too.
// POST /api/admin/cakes — add a cake.
import { db } from "@/lib/server/db";
import { guard } from "@/lib/server/admin";
import { CakeInput, dbMessage, firstIssue } from "@/lib/server/admin-cakes";
import { forgetCakes } from "@/lib/server/cakes";

export async function GET(req: Request) {
  const g = await guard(req);
  if ("res" in g) return g.res;
  const sb = db();
  const [{ data, error }, avail] = await Promise.all([sb.from("cakes").select("*").order("sort").order("id"), sb.rpc("availability")]);
  if (error) return Response.json({ error: dbMessage(error) }, { status: 500 });
  const taken = (avail.data as { cakes?: Record<string, number> } | null)?.cakes ?? {}; // sold + held, per cake id
  return Response.json({ cakes: data, taken, me: g.email }, { headers: { "Cache-Control": "no-store" } });
}

// PATCH /api/admin/cakes — new menu order: { order: [id, id, …] }, first id first on the site.
export async function PATCH(req: Request) {
  const g = await guard(req);
  if ("res" in g) return g.res;
  const body = (await req.json().catch(() => null)) as { order?: unknown } | null;
  const order = body?.order;
  if (!Array.isArray(order) || order.length === 0 || order.length > 200 || !order.every((n) => Number.isInteger(n) && n >= 0)
    || new Set(order).size !== order.length) {
    return Response.json({ error: "Дараалал буруу байна" }, { status: 400 });
  }
  const sb = db();
  const { data: now, error: e1 } = await sb.from("cakes").select("id, sort");
  if (e1) return Response.json({ error: dbMessage(e1) }, { status: 500 });
  const was = new Map((now ?? []).map((r) => [r.id as number, r.sort as number]));
  if (order.length !== was.size || !order.every((id) => was.has(id))) {
    return Response.json({ error: "Бялууны жагсаалт өөрчлөгдсөн байна. Хуудсаа сэргээнэ үү." }, { status: 409 });
  }
  const changed = (order as number[]).map((id, i) => ({ id, sort: i + 1 })).filter((r) => was.get(r.id) !== r.sort);
  const results = await Promise.all(changed.map((r) => sb.from("cakes").update({ sort: r.sort }).eq("id", r.id)));
  const bad = results.find((r) => r.error);
  if (bad?.error) return Response.json({ error: dbMessage(bad.error) }, { status: 500 });
  forgetCakes();
  return Response.json({ ok: true, changed: changed.length });
}

export async function POST(req: Request) {
  const g = await guard(req);
  if ("res" in g) return g.res;
  const parsed = CakeInput.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: firstIssue(parsed.error) }, { status: 400 });

  const sb = db();
  // New id = one past the largest. Ids are never reused, because old carts may still hold them.
  const { data: top, error: e1 } = await sb.from("cakes").select("id").order("id", { ascending: false }).limit(1).maybeSingle();
  if (e1) return Response.json({ error: dbMessage(e1) }, { status: 500 });
  const id = (top?.id ?? -1) + 1;

  const { data, error } = await sb
    .from("cakes")
    .insert({ ...parsed.data, id, updated_by: g.email })
    .select("*")
    .single();
  if (error) return Response.json({ error: dbMessage(error) }, { status: 400 });
  forgetCakes();
  return Response.json({ cake: data });
}
