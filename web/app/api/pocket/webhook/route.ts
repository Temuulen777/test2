// POST /api/pocket/webhook — Pocket says an invoice changed (paid, cancelled, waiting for approval).
// Pocket does not sign it, so the body is only a hint: we look the order up and ask Pocket again.
import { after } from "next/server";
import { db } from "@/lib/server/db";
import { sendConfirmation } from "@/lib/server/confirm";
import { pocketReady, syncPocketOrder } from "@/lib/server/pocket";

type Hook = { orderNumber?: string; invoiceId?: number; invoiceState?: number };

/** "3f2a…" (32 hex) → "3f2a…-…" uuid */
const toUuid = (n: string) =>
  /^[0-9a-f]{32}$/i.test(n) ? `${n.slice(0, 8)}-${n.slice(8, 12)}-${n.slice(12, 16)}-${n.slice(16, 20)}-${n.slice(20)}` : null;

export async function POST(req: Request) {
  if (!pocketReady()) return new Response("off", { status: 404 });
  const hook = (await req.json().catch(() => null)) as Hook | null;
  const id = toUuid(String(hook?.orderNumber ?? ""));
  if (!id) return new Response("ok", { status: 200 }); // not one of ours

  const { data: o } = await db().from("orders").select("id, total, status, pay_method").eq("id", id).maybeSingle();
  if (!o || o.pay_method !== "pocket") return new Response("ok", { status: 200 });
  if (o.status === "paid") return new Response("ok (seen)", { status: 200 });

  try {
    if ((await syncPocketOrder(o)) === "paid") after(() => sendConfirmation(o.id));
  } catch (e) {
    console.error("pocket webhook", e);
    return new Response("retry", { status: 500 });
  }
  return new Response("ok", { status: 200 });
}
