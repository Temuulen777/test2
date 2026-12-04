// PUT    /api/admin/cakes/:id — save a cake.
// DELETE /api/admin/cakes/:id — remove it. (Hiding is usually better: orders keep the name either way.)
import { db } from "@/lib/server/db";
import { guard } from "@/lib/server/admin";
import { CakeInput, dbMessage, firstIssue } from "@/lib/server/admin-cakes";
import { forgetCakes } from "@/lib/server/cakes";

const idOf = async (ctx: RouteContext<"/api/admin/cakes/[id]">) => {
  const { id } = await ctx.params;
  return /^\d{1,4}$/.test(id) ? Number(id) : null;
};

export async function PUT(req: Request, ctx: RouteContext<"/api/admin/cakes/[id]">) {
  const g = await guard(req);
  if ("res" in g) return g.res;
  const id = await idOf(ctx);
  if (id === null) return Response.json({ error: "Олдсонгүй" }, { status: 404 });
  const parsed = CakeInput.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: firstIssue(parsed.error) }, { status: 400 });

  const { data, error } = await db()
    .from("cakes")
    .update({ ...parsed.data, updated_at: new Date().toISOString(), updated_by: g.email })
    .eq("id", id)
    .select("*")
    .maybeSingle();
  if (error) return Response.json({ error: dbMessage(error) }, { status: 400 });
  if (!data) return Response.json({ error: "Олдсонгүй" }, { status: 404 });
  forgetCakes();
  return Response.json({ cake: data });
}

export async function DELETE(req: Request, ctx: RouteContext<"/api/admin/cakes/[id]">) {
  const g = await guard(req);
  if ("res" in g) return g.res;
  const id = await idOf(ctx);
  if (id === null) return Response.json({ error: "Олдсонгүй" }, { status: 404 });
  const { error } = await db().from("cakes").delete().eq("id", id);
  if (error) return Response.json({ error: dbMessage(error) }, { status: 400 });
  forgetCakes();
  return Response.json({ ok: true });
}
