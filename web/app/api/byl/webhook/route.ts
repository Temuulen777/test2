// POST /api/byl/webhook — BYL tells us a checkout was paid.
// 1) the signature must match, 2) each event is handled once (BYL retries up to 8 times),
// 3) we ask BYL for the checkout again and only trust that answer.
import { after } from "next/server";
import { db } from "@/lib/server/db";
import { sendConfirmation } from "@/lib/server/confirm";
import { getCheckout, verifySignature } from "@/lib/server/byl";

type Event = { id?: string | number; type?: string; data?: { id?: string | number; object?: { id?: string | number } } };

export async function POST(req: Request) {
  const raw = await req.text();
  if (!(await verifySignature(raw, req.headers.get("byl-signature")))) {
    return new Response("bad signature", { status: 401 });
  }

  let event: Event;
  try { event = JSON.parse(raw); } catch { return new Response("bad json", { status: 400 }); }
  const type = String(event.type ?? "");
  const checkoutId = event.data?.object?.id ?? event.data?.id;
  const eventId = String(event.id ?? `${type}:${checkoutId}`);

  const sb = db();
  const { error: dup } = await sb.from("webhook_events").insert({ id: eventId, type, payload: event });
  if (dup) {
    if (dup.code === "23505") return new Response("ok (seen)", { status: 200 }); // already handled
    console.error("webhook_events insert", dup);
    return new Response("db error", { status: 500 }); // BYL will retry
  }

  if (type === "checkout.completed" && checkoutId != null) {
    try {
      const c = await getCheckout(checkoutId);
      if (c.status === "complete" && c.client_reference_id) {
        const { error } = await sb
          .from("orders")
          .update({ status: "paid", paid_at: new Date().toISOString() })
          .eq("id", c.client_reference_id)
          .eq("byl_checkout_id", String(c.id))
          .eq("status", "pending");
        if (error) throw error;
        const orderId = c.client_reference_id;
        after(() => sendConfirmation(orderId)); // after the reply: BYL wants an answer within 5 s
      }
    } catch (e) {
      console.error("webhook handle", e);
      await sb.from("webhook_events").delete().eq("id", eventId); // let the retry try again
      return new Response("retry", { status: 500 });
    }
  }
  return new Response("ok", { status: 200 });
}
