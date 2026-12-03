import "server-only";
// E-mail through Cloudflare Email Service (Workers binding "EMAIL" in wrangler.jsonc).
// The sending domain nomadd.space must be onboarded: Dashboard → Email Service → Email Sending.
import { getCloudflareContext } from "@opennextjs/cloudflare";

type Address = string | { email: string; name: string };
type Message = { from: Address; to: Address | Address[]; subject: string; html?: string; text?: string };
type SendEmailBinding = { send(message: Message): Promise<{ messageId: string }> };

declare global {
  interface CloudflareEnv {
    EMAIL?: SendEmailBinding;
  }
}

export const FROM = { email: "noreply@nomadd.space", name: "Coffee Namu" };

export class MailError extends Error {
  constructor(public code: string, message: string) { super(message); }
}

export async function sendMail(m: Omit<Message, "from">) {
  const mailer = getCloudflareContext().env.EMAIL;
  if (!mailer) throw new MailError("E_NO_BINDING", "EMAIL binding is not configured");
  try {
    return await mailer.send({ from: FROM, ...m });
  } catch (e) {
    const err = e as { code?: string; message?: string };
    throw new MailError(err.code || "E_UNKNOWN", err.message || String(e));
  }
}
