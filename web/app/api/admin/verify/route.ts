// POST /api/admin/verify — finish signing in, either with
//   { token }          from the e-mailed link (…/?t=…), or
//   { email, code }    the 6-digit code from the same e-mail.
import { z } from "zod";
import { isAdminEmail, normEmail, sameOrigin, startSession, checkCode, redeemLinkToken } from "@/lib/server/admin";

const Body = z.union([
  z.object({ token: z.string().regex(/^[\w-]{40,50}$/) }),
  z.object({ email: z.string().trim().email().max(200), code: z.string().trim().regex(/^\d{6}$/) }),
]);

const no = (msg: string, status = 401) => Response.json({ error: msg }, { status });

export async function POST(req: Request) {
  if (!sameOrigin(req)) return no("Хүсэлт буруу байна", 403);
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return no("Код буруу байна", 400);
  const b = parsed.data;

  let email: string | null = null;
  try {
    if ("token" in b) {
      email = await redeemLinkToken(b.token);
      if (!email) return no("Холбоос хүчингүй эсвэл хугацаа нь дууссан байна. Шинэ код авна уу.");
    } else {
      const r = await checkCode(b.email, b.code);
      if (r === "wrong") return no("Код буруу байна");
      if (r === "locked") return no("Олон удаа буруу оруулсан. Шинэ код авна уу.");
      if (r === "expired") return no("Кодын хугацаа дууссан эсвэл ашиглагдсан байна. Шинэ код авна уу.");
      email = normEmail(b.email);
    }
    if (!(await isAdminEmail(email))) return no("Энэ имэйл админ биш байна", 403);
  } catch (e) {
    console.error(e);
    return no("Сервертэй холбогдож чадсангүй", 503);
  }
  await startSession(email);
  return Response.json({ email });
}
