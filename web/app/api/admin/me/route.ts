// GET /api/admin/me — who is signed in ({ email: null } when nobody).
import { currentAdmin } from "@/lib/server/admin";

export async function GET() {
  let email: string | null = null;
  try { email = await currentAdmin(); } catch (e) { console.error(e); }
  return Response.json({ email }, { headers: { "Cache-Control": "no-store" } });
}
