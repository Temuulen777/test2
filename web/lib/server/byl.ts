import "server-only";
// BYL.mn payments (QPay, SocialPay, Pocket …): https://byl.mn/docs
import { env } from "./env";

const BASE = "https://byl.mn/api/v1";

type LineItem = { name: string; ref: string; unitAmount: number; quantity: number };
export type BylCheckout = {
  id: string | number;
  url?: string;
  status?: "open" | "pending" | "complete" | "expired";
  client_reference_id?: string;
};

async function call<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}/projects/${env("BYL_PROJECT_ID")}${path}`, {
    ...init,
    headers: { Authorization: `Bearer ${env("BYL_TOKEN")}`, Accept: "application/json", "Content-Type": "application/json" },
    signal: AbortSignal.timeout(10_000),
  });
  const body = (await res.json().catch(() => ({}))) as { data?: T; message?: string };
  if (!res.ok || !body.data) throw new Error(`BYL ${res.status}: ${body.message ?? "no data"}`);
  return body.data;
}

/** Payment page for an order; the customer is sent to its url. */
export function createCheckout(o: { orderId: string; items: LineItem[]; successUrl: string; cancelUrl: string }) {
  return call<BylCheckout>("/checkouts", {
    method: "POST",
    body: JSON.stringify({
      client_reference_id: o.orderId, // ≤ 48 chars: our order id
      success_url: o.successUrl,
      cancel_url: o.cancelUrl,
      phone_number_collection: false, // we already have the phone
      email_collection: false,
      items: o.items.map((i) => ({
        quantity: i.quantity,
        price_data: { unit_amount: i.unitAmount, product_data: { name: i.name, client_reference_id: i.ref } },
      })),
    }),
  });
}

/** The checkout as BYL has it now (a webhook is only a hint; this is the truth). */
export const getCheckout = (id: string | number) => call<BylCheckout>(`/checkouts/${encodeURIComponent(String(id))}`);

/** Byl-Signature = HMAC-SHA256(raw body, signing secret) as hex. Compared in constant time. */
export async function verifySignature(raw: string, signature: string | null) {
  const secret = env("BYL_WEBHOOK_SECRET");
  if (!secret || !signature) return false;
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const mac = new Uint8Array(await crypto.subtle.sign("HMAC", key, enc.encode(raw)));
  const expected = Array.from(mac, (b) => b.toString(16).padStart(2, "0")).join("");
  const got = signature.trim().toLowerCase();
  if (got.length !== expected.length) return false;
  let diff = 0;
  for (let i = 0; i < got.length; i++) diff |= got.charCodeAt(i) ^ expected.charCodeAt(i);
  return diff === 0;
}
