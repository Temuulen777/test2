// GET /api/order?id=… — status of one order for the "thank you" page.
// The id is a random UUID only the customer has; the answer holds no name or phone.
import { after } from "next/server";
import { db } from "@/lib/server/db";
import { sendConfirmation } from "@/lib/server/confirm";
import { getCheckout } from "@/lib/server/byl";
import { paymentsReady } from "@/lib/server/env";
import { pocketDeeplink, pocketReady, syncPocketOrder } from "@/lib/server/pocket";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function GET(req: Request) {
  const id = new URL(req.url).searchParams.get("id") ?? "";
  if (!UUID.test(id) || !paymentsReady()) return Response.json({ error: "not found" }, { status: 404 });

  const sb = db();
  const { data: o } = await sb
    .from("orders")
    .select("id, status, total, branch_id, pickup_date, pickup_time, byl_checkout_id, pay_method, pocket_qr, order_items(cake_name, size, qty)")
    .eq("id", id)
    .maybeSingle();
  if (!o) return Response.json({ error: "not found" }, { status: 404 });

  // Webhook late? Ask BYL directly, so the customer is not left waiting
  if (o.status === "pending" && o.pay_method === "pocket" && pocketReady()) {
    try { if ((await syncPocketOrder(o)) === "paid") o.status = "paid"; } catch { /* keep "pending" */ }
  } else if (o.status === "pending" && o.byl_checkout_id) {
    try {
      const c = await getCheckout(o.byl_checkout_id);
      if (c.status === "complete" && c.client_reference_id === o.id) {
        await sb.from("orders").update({ status: "paid", paid_at: new Date().toISOString() }).eq("id", o.id).eq("status", "pending");
        o.status = "paid";
      }
    } catch { /* keep "pending" */ }
  }

  // If the webhook's e-mail did not go out, try again (sent at most once)
  if (o.status === "paid") after(() => sendConfirmation(o.id));

  // While a Pocket order waits, the page shows its QR and the link into the Pocket app
  const pocket = o.pay_method === "pocket" && o.status === "pending" && o.pocket_qr
    ? { qr: o.pocket_qr, link: pocketDeeplink(o.pocket_qr) } : null;
  const pub = { ...o, byl_checkout_id: undefined, pocket_qr: undefined, pocket };
  return Response.json(pub, { headers: { "Cache-Control": "no-store" } });
}
