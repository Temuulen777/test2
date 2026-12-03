// POST /api/admin/login { email } — e-mail a one-time code and sign-in link to an admin.
// Addresses that are not admins get the same answer and no e-mail, so the list stays private.
import { z } from "zod";
import { codeCooldown, dropLoginCode, isAdminEmail, newLoginCode, normEmail, sameOrigin } from "@/lib/server/admin";
import { MailError, sendMail } from "@/lib/server/mail";

const Body = z.object({ email: z.string().trim().email().max(200) });
const SENT = "Хэрэв энэ имэйл админ бол нэвтрэх код илгээгдлээ. Имэйлээ шалгана уу (Spam хавтсыг ч бас).";
const fail = (error: string, status: number) => Response.json({ error }, { status });

export async function POST(req: Request) {
  if (!sameOrigin(req)) return fail("Хүсэлт буруу байна", 403);
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return fail("Имэйл хаяг буруу байна", 400);
  const email = normEmail(parsed.data.email);

  let login;
  try {
    if (!(await isAdminEmail(email))) return Response.json({ message: SENT });
    const wait = await codeCooldown(email);
    if (wait > 0) return fail(wait > 90 ? `Хэт олон удаа илгээлээ. ${Math.ceil(wait / 60)} минутын дараа оролдоно уу.` : `${wait} секундын дараа дахин илгээж болно.`, 429);
    login = await newLoginCode(email);
  } catch (e) {
    console.error(e);
    return fail("Сервертэй холбогдож чадсангүй", 503);
  }

  // The link brings the admin back to the page they asked from: admin.nomadd.space/ (or /admin locally)
  const here = new URL(req.url);
  const link = `${here.origin}${here.host.startsWith("admin.") ? "/" : "/admin"}?t=${login.token}`;

  try {
    await sendMail({
      to: email,
      subject: `Coffee Namu админ — нэвтрэх код ${login.code}`,
      text: `Coffee Namu админд нэвтрэх код: ${login.code}\n\nЭсвэл энэ холбоосоор нэвтэрнэ үү:\n${link}\n\nКод ${login.minutes} минут хүчинтэй, нэг удаа ашиглана. Та хүсээгүй бол энэ имэйлийг үл тоомсорлоно уу.`,
      html: `<div style="font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;max-width:420px;margin:0 auto;padding:24px;color:#1d1d1f">
  <h2 style="margin:0 0 16px">Coffee Namu админ</h2>
  <p style="margin:0 0 8px">Нэвтрэх код:</p>
  <p style="font-size:32px;font-weight:700;letter-spacing:6px;margin:0 0 20px">${login.code}</p>
  <p style="margin:0 0 20px"><a href="${link}" style="display:inline-block;background:#b5232f;color:#fff;text-decoration:none;padding:12px 20px;border-radius:10px;font-weight:600">Нэвтрэх</a></p>
  <p style="color:#6b6b70;font-size:13px;margin:0">Код ${login.minutes} минут хүчинтэй, нэг удаа ашиглана. Та хүсээгүй бол энэ имэйлийг үл тоомсорлоно уу.</p>
</div>`,
    });
  } catch (e) {
    await dropLoginCode(login.id).catch(() => {});
    const code = e instanceof MailError ? e.code : "E_UNKNOWN";
    console.error("admin mail", code, (e as Error).message);
    const msg =
      code === "E_SENDER_DOMAIN_NOT_AVAILABLE" || code === "E_SENDER_DOMAIN_NOT_CONFIGURED" || code === "E_EMAIL_SENDING_NOT_READY" || code === "E_SENDER_NOT_VERIFIED"
        ? "Имэйл илгээх домэйн (nomadd.space) Cloudflare Email Sending дээр бэлэн болоогүй байна."
        : code === "E_RATE_LIMIT_EXCEEDED" || code === "E_DAILY_LIMIT_EXCEEDED"
          ? "Имэйл илгээх хязгаар хэтэрлээ. Түр хүлээгээд оролдоно уу."
          : code === "E_RECIPIENT_PLAN_RESTRICTED" || code === "E_RECIPIENT_NOT_ALLOWED"
            ? "Cloudflare одоогоор зөвхөн баталгаажсан хаяг руу имэйл илгээж байна. Энэ хаягийг Email Routing → Destination addresses-д баталгаажуулах эсвэл Workers Paid plan идэвхжүүлнэ үү."
          : code === "E_NO_BINDING"
            ? "Имэйл илгээх тохиргоо (EMAIL binding) алга."
            : "Имэйл илгээж чадсангүй. Дахин оролдоно уу.";
    return fail(msg, 502);
  }
  return Response.json({ message: SENT });
}
