// POST /api/admin/logout — sign out on this browser.
import { endSession, sameOrigin } from "@/lib/server/admin";

export async function POST(req: Request) {
  if (!sameOrigin(req)) return Response.json({ error: "Хүсэлт буруу байна" }, { status: 403 });
  await endSession();
  return Response.json({ ok: true });
}
