// GET /api/admin/pocket — admins only: do our Pocket keys work? (yes/no and Pocket's message; never the keys)
import { guard } from "@/lib/server/admin";
import { pocketCheck } from "@/lib/server/pocket";

export async function GET(req: Request) {
  const g = await guard(req);
  if ("res" in g) return g.res;
  return Response.json(await pocketCheck(), { headers: { "Cache-Control": "no-store" } });
}
