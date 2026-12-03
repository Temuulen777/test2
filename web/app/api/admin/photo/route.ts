// POST /api/admin/photo (form field "file") — upload a cake photo, get its public URL.
import { db } from "@/lib/server/db";
import { env } from "@/lib/server/env";
import { guard } from "@/lib/server/admin";

const TYPES: Record<string, string> = { "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp" };
const MAX = 5 * 1024 * 1024;

export async function POST(req: Request) {
  const g = await guard(req);
  if ("res" in g) return g.res;
  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) return Response.json({ error: "Зураг сонгоно уу" }, { status: 400 });
  const ext = TYPES[file.type];
  if (!ext) return Response.json({ error: "Зөвхөн PNG, JPG, WEBP зураг" }, { status: 400 });
  if (file.size > MAX) return Response.json({ error: "Зураг 5 MB-аас бага байх ёстой" }, { status: 400 });

  const path = `${Date.now()}-${crypto.randomUUID().slice(0, 8)}.${ext}`;
  const { error } = await db().storage.from("cake-photos").upload(path, await file.arrayBuffer(), {
    contentType: file.type,
    cacheControl: "31536000",
    upsert: false,
  });
  if (error) {
    console.error("photo upload", error);
    return Response.json({ error: "Зураг хуулж чадсангүй: " + error.message }, { status: 500 });
  }
  return Response.json({ url: `${env("SUPABASE_URL")}/storage/v1/object/public/cake-photos/${path}` });
}
