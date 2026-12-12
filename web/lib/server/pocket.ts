import "server-only";
// Pocket Zero (pay later, no deposit) — Pocket Payment Gateway v2.0.3.
// Flow: token (client credentials) → invoice (QR + pckt:// link) → customer pays in the Pocket app →
// Pocket calls our webhook → we ask Pocket for the invoice again and trust only "paid".
import { db } from "./db";
import { env } from "./env";

/** Pocket Zero takes invoices from 100,000₮ to 10,000,000₮ */
export const POCKET_MIN = 100_000;
export const POCKET_MAX = 10_000_000;

const HOSTS = {
  production: { sso: "https://sso.invescore.mn", api: "https://service.invescore.mn/merchant" },
  staging: { sso: "https://sso-staging.pocket.mn", api: "https://service-staging.pocket.mn/merchant" },
};
const host = () => HOSTS[env("POCKET_ENV") === "staging" ? "staging" : "production"];

export const pocketReady = () =>
  !!(env("POCKET_CLIENT_ID") && env("POCKET_CLIENT_SECRET") && env("POCKET_TERMINAL_ID"));

// ---- Token: lives 600 s; kept per isolate and renewed a minute early ----
let token: { value: string; until: number } | null = null;

async function getToken(): Promise<string> {
  if (token && Date.now() < token.until) return token.value;
  const body = new URLSearchParams({
    client_id: env("POCKET_CLIENT_ID").trim(), // a pasted key can carry a space or line break
    client_secret: env("POCKET_CLIENT_SECRET").trim(),
    grant_type: "client_credentials",
  });
  // The guide has /realms/…; older Keycloak hosts still answer only under /auth/realms/…
  for (const prefix of ["", "/auth"]) {
    const res = await fetch(`${host().sso}${prefix}/realms/invescore/protocol/openid-connect/token`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body,
      signal: AbortSignal.timeout(10_000),
    });
    if (res.status === 404) continue;
    const data = (await res.json().catch(() => ({}))) as { access_token?: string; expires_in?: number; error_description?: string };
    if (!res.ok || !data.access_token) throw new Error(`Pocket token ${res.status}: ${data.error_description ?? "no token"}`);
    token = { value: data.access_token, until: Date.now() + Math.max(60, (data.expires_in ?? 600) - 60) * 1000 };
    return token.value;
  }
  throw new Error("Pocket token: endpoint not found");
}

/** Admin check: do our keys sign in to Pocket — on production, and on staging (maybe they are test keys)?
 *  Never returns the keys; only their length and whether they had spaces around them. */
export async function pocketCheck() {
  const id = env("POCKET_CLIENT_ID"), secret = env("POCKET_CLIENT_SECRET");
  const has = { client_id: !!id, client_secret: !!secret, terminal_id: !!env("POCKET_TERMINAL_ID") };
  const shape = {
    id_length: id.trim().length, secret_length: secret.trim().length,
    spaces_trimmed: id !== id.trim() || secret !== secret.trim(),
  };
  if (!has.client_id || !has.client_secret) return { ok: false, has, shape, error: "Түлхүүр Cloudflare-д ороогүй" };
  const body = new URLSearchParams({ client_id: id.trim(), client_secret: secret.trim(), grant_type: "client_credentials" });
  const tries: Record<string, string> = {};
  for (const [name, h] of Object.entries(HOSTS)) {
    for (const prefix of ["", "/auth"]) {
      try {
        const res = await fetch(`${h.sso}${prefix}/realms/invescore/protocol/openid-connect/token`, {
          method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body, signal: AbortSignal.timeout(10_000),
        });
        if (res.status === 404) continue;
        const d = (await res.json().catch(() => ({}))) as { access_token?: string; error_description?: string };
        tries[name] = res.ok && d.access_token ? "OK" : `${res.status} ${d.error_description ?? ""}`.trim();
      } catch (e) {
        tries[name] = (e as Error).message;
      }
      break;
    }
  }
  token = null;
  const using = env("POCKET_ENV") === "staging" ? "staging" : "production";
  return { ok: tries[using] === "OK", using, tries, has, shape };
}

async function call<T>(path: string, init: { method: "GET" | "POST"; body?: unknown }): Promise<T> {
  const send = async () =>
    fetch(`${host().api}${path}`, {
      method: init.method,
      headers: { Authorization: `Bearer ${await getToken()}`, "Content-Type": "application/json", Accept: "application/json" },
      body: init.body === undefined ? undefined : JSON.stringify(init.body),
      signal: AbortSignal.timeout(15_000),
    });
  let res = await send();
  if (res.status === 401) { token = null; res = await send(); } // token revoked early: one fresh try
  const data = (await res.json().catch(() => ({}))) as T & { message?: string; error?: string };
  if (!res.ok) throw new Error(`Pocket ${path} ${res.status}: ${data.message ?? data.error ?? "error"}`);
  return data;
}

/** Our order id without dashes: 32 characters, Pocket's limit for orderNumber */
export const pocketOrderNumber = (orderId: string) => orderId.replace(/-/g, "");

// ---- Webhook address: set once per isolate, before the first invoice ----
let hookSet = false;
async function ensureWebhook(site: string) {
  if (hookSet) return;
  try {
    await call("/pg/config", { method: "POST", body: { fallBackUrl: `${site}/api/pocket/webhook` } });
    hookSet = true;
  } catch (e) {
    console.error("pocket webhook config", e); // the order page still asks Pocket itself
  }
}

export type PocketInvoice = { id: number; qr: string; orderNumber: string; deeplink: string };

/** A Pocket Zero invoice for an order; the customer pays it in the Pocket app */
export async function createPocketInvoice(o: { orderId: string; amount: number; info: string; site: string }) {
  await ensureWebhook(o.site);
  return call<PocketInvoice>("/v2/invoicing/generate-invoice", {
    method: "POST",
    body: {
      terminalId: Number(env("POCKET_TERMINAL_ID")),
      amount: o.amount,
      info: o.info.slice(0, 200),
      orderNumber: pocketOrderNumber(o.orderId),
      invoiceType: "ZERO",
      channel: "ecommerce",
    },
  });
}

export type PocketState = "pending" | "paid" | "cancelled" | "rejected" | "processing" | "processed" | "unsuccess";
export type PocketInvoiceInfo = { id: number; state: PocketState; amount: number; orderNumber: string | null };

/** The invoice as Pocket has it now. Only state "paid" means paid. */
export const getPocketInvoice = (orderId: string) =>
  call<PocketInvoiceInfo>("/v2/invoicing/invoices/order-number", {
    method: "POST",
    body: { terminalId: Number(env("POCKET_TERMINAL_ID")), orderNumber: pocketOrderNumber(orderId) },
  });

/** pckt:// link that opens the Pocket app on the invoice */
export const pocketDeeplink = (qr: string) => `pckt://payment?qr=${qr}`; // as Pocket itself writes it (not encoded)

/** Ask Pocket about an order paid this way and mark it paid if the invoice is paid in full.
 *  Used by the webhook (a hint only) and by the order page while it waits. Returns the new status. */
export async function syncPocketOrder(o: { id: string; total: number }): Promise<"paid" | "pending"> {
  const inv = await getPocketInvoice(o.id);
  if (inv.state !== "paid" || Number(inv.amount) < o.total) return "pending";
  const { error } = await db()
    .from("orders")
    .update({ status: "paid", paid_at: new Date().toISOString() })
    .eq("id", o.id)
    .eq("pay_method", "pocket")
    .eq("status", "pending"); // already paid: nothing to change
  if (error) throw error;
  return "paid";
}
