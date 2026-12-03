import "server-only";
// Admin sign-in. The Worker e-mails a one-time code + link (Cloudflare Email Service); after that the admin
// holds our own signed cookie. Every admin request checks the cookie and that the e-mail is still
// in public.admins, so removing a row there locks that person out at once.
import { cookies } from "next/headers";
import { db } from "./db";
import { env } from "./env";

const COOKIE = "namu_admin";
const DAYS = 7;

const enc = new TextEncoder();
const b64url = (b: ArrayBuffer | Uint8Array) =>
  btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const fromB64url = (s: string) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));

// Signing key comes from the service role key (already a server secret), so no extra secret to set.
async function key() {
  const secret = env("SUPABASE_SERVICE_ROLE_KEY");
  if (!secret) throw new Error("admin: SUPABASE_SERVICE_ROLE_KEY is not set");
  return crypto.subtle.importKey("raw", enc.encode("namu-admin-session:" + secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]);
}

export const normEmail = (e: string) => e.trim().toLowerCase();

export async function isAdminEmail(email: string) {
  const { data, error } = await db().from("admins").select("email").eq("email", normEmail(email)).maybeSingle();
  if (error) throw new Error("admins: " + error.message);
  return !!data;
}

/** Sign the admin in on this browser. Call only after Supabase confirmed the e-mail. */
export async function startSession(email: string) {
  const body = b64url(enc.encode(JSON.stringify({ e: normEmail(email), x: Date.now() + DAYS * 864e5 })));
  const sig = b64url(await crypto.subtle.sign("HMAC", await key(), enc.encode(body)));
  (await cookies()).set(COOKIE, `${body}.${sig}`, {
    httpOnly: true, secure: true, sameSite: "strict", path: "/", maxAge: DAYS * 86400,
  });
}

export async function endSession() {
  (await cookies()).delete(COOKIE);
}

/** The signed-in admin's e-mail, or null. */
export async function currentAdmin(): Promise<string | null> {
  const raw = (await cookies()).get(COOKIE)?.value;
  if (!raw) return null;
  const [body, sig] = raw.split(".");
  if (!body || !sig) return null;
  try {
    const ok = await crypto.subtle.verify("HMAC", await key(), fromB64url(sig), enc.encode(body));
    if (!ok) return null;
    const { e, x } = JSON.parse(new TextDecoder().decode(fromB64url(body))) as { e?: unknown; x?: unknown };
    if (typeof e !== "string" || typeof x !== "number" || x < Date.now()) return null;
    return (await isAdminEmail(e)) ? e : null;
  } catch {
    return null;
  }
}

// ---- One-time sign-in codes (public.admin_login_codes) ----
const CODE_MINUTES = 10;
const MAX_TRIES = 5;

async function hash(kind: string, value: string) {
  const d = await crypto.subtle.digest("SHA-256", enc.encode(`namu-admin-${kind}:${value}`));
  return b64url(d);
}

/** Seconds to wait before another code may be sent to this e-mail (0 = may send now). */
export async function codeCooldown(email: string) {
  const since = new Date(Date.now() - 3600_000).toISOString();
  const { data, error } = await db().from("admin_login_codes").select("created_at")
    .eq("email", normEmail(email)).gte("created_at", since).order("created_at", { ascending: false });
  if (error) throw new Error("login codes: " + error.message);
  if (!data.length) return 0;
  if (data.length >= 8) return Math.ceil((new Date(data[data.length - 1].created_at).getTime() + 3600_000 - Date.now()) / 1000);
  return Math.max(0, Math.ceil((new Date(data[0].created_at).getTime() + 60_000 - Date.now()) / 1000));
}

/** A new code and link token for this admin. Earlier unused codes stop working. */
export async function newLoginCode(email: string) {
  const e = normEmail(email);
  const n = crypto.getRandomValues(new Uint32Array(1))[0] % 1_000_000;
  const code = String(n).padStart(6, "0");
  const token = b64url(crypto.getRandomValues(new Uint8Array(32)));
  const sb = db();
  await sb.from("admin_login_codes").update({ used_at: new Date().toISOString() }).eq("email", e).is("used_at", null);
  const { data, error } = await sb.from("admin_login_codes").insert({
    email: e, code_hash: await hash("code", e + ":" + code), token_hash: await hash("token", token),
    expires_at: new Date(Date.now() + CODE_MINUTES * 60_000).toISOString(),
  }).select("id").single();
  if (error) throw new Error("login codes: " + error.message);
  return { id: data.id as number, code, token, minutes: CODE_MINUTES };
}

export const dropLoginCode = async (id: number) => { await db().from("admin_login_codes").delete().eq("id", id); };

/** The e-mail behind a link token, used once; null if wrong, used or expired. */
export async function redeemLinkToken(token: string): Promise<string | null> {
  const now = new Date().toISOString();
  const { data } = await db().from("admin_login_codes").update({ used_at: now })
    .eq("token_hash", await hash("token", token)).is("used_at", null).gt("expires_at", now)
    .select("email").maybeSingle();
  return data?.email ?? null;
}

/** Checks a typed code against the admin's latest one. */
export async function checkCode(email: string, code: string): Promise<"ok" | "wrong" | "locked" | "expired"> {
  const e = normEmail(email);
  const sb = db();
  const now = new Date().toISOString();
  const { data: row } = await sb.from("admin_login_codes").select("id, code_hash, attempts")
    .eq("email", e).is("used_at", null).gt("expires_at", now)
    .order("created_at", { ascending: false }).limit(1).maybeSingle();
  if (!row) return "expired";
  if (row.attempts >= MAX_TRIES) return "locked";
  if (row.code_hash !== (await hash("code", e + ":" + code))) {
    await sb.from("admin_login_codes").update({ attempts: row.attempts + 1 }).eq("id", row.id);
    return row.attempts + 1 >= MAX_TRIES ? "locked" : "wrong";
  }
  const { data: used } = await sb.from("admin_login_codes").update({ used_at: now }).eq("id", row.id).is("used_at", null).select("id").maybeSingle();
  return used ? "ok" : "expired";
}

/** Requests that change something must come from this site (the cookie is also SameSite=Strict). */
export function sameOrigin(req: Request) {
  const origin = req.headers.get("origin");
  return !!origin && origin === new URL(req.url).origin;
}

/** For admin route handlers: the admin's e-mail, or a Response to return as is. */
export async function guard(req: Request): Promise<{ email: string } | { res: Response }> {
  if (req.method !== "GET" && !sameOrigin(req)) return { res: Response.json({ error: "Хүсэлт буруу байна" }, { status: 403 }) };
  const email = await currentAdmin();
  if (!email) return { res: Response.json({ error: "Дахин нэвтэрнэ үү" }, { status: 401 }) };
  return { email };
}
