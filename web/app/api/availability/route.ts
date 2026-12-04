// GET /api/availability — is ordering open, places left per branch / day / time, cakes left.
// No names or phones: only counts.
import { getAvailability } from "@/lib/server/availability";

export async function GET() {
  try {
    return Response.json(await getAvailability(), { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    console.error(e);
    return Response.json({ error: "unavailable" }, { status: 503 });
  }
}
