import "server-only";
// What an admin may save for a cake: checked here, and again by the table's own constraints.
import { z } from "zod";
import { env } from "./env";

const price = z.number().int().min(1000).max(10_000_000).nullable();

export const photoOk = (p: string) =>
  /^[\w.-]+\.(png|jpe?g|webp)$/i.test(p) || // a file already in /public/assets
  p.startsWith(`${env("SUPABASE_URL")}/storage/v1/object/public/cake-photos/`); // uploaded at /admin

export const CakeInput = z
  .object({
    slug: z.string().trim().toLowerCase().max(40).regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Холбоос нэр: зөвхөн латин жижиг үсэг, тоо, зураас"),
    name: z.string().trim().min(1, "Нэр хоосон байна").max(60),
    sizes: z.array(z.union([z.literal(15), z.literal(21)])).min(1, "Дор хаяж нэг хэмжээ сонгоно уу").max(2),
    price15: price,
    price21: price,
    photo: z.string().trim().max(500).refine(photoOk, "Зураг буруу байна"),
    gallery: z.array(z.string().trim().max(500).refine(photoOk, "Нэмэлт зураг буруу байна")).max(8, "Нэмэлт зураг 8-аас ихгүй").default([]),
    code: z.string().trim().max(20).nullable(),
    feature_mn: z.string().trim().max(1000).nullable(),
    feature_en: z.string().trim().max(1000).nullable(),
    sort: z.number().int().min(-999).max(999),
    stock: z.number().int().min(0).max(100000).nullable(),
    hidden: z.boolean(),
  })
  .refine((c) => !c.sizes.includes(15) || c.price15 != null, { message: "15 см-ийн үнийг оруулна уу", path: ["price15"] })
  .refine((c) => !c.sizes.includes(21) || c.price21 != null, { message: "21 см-ийн үнийг оруулна уу", path: ["price21"] })
  .transform((c) => ({
    ...c,
    sizes: [...new Set(c.sizes)].sort((a, b) => a - b),
    code: c.code || null,
    feature_mn: c.feature_mn || null,
    feature_en: c.feature_en || null,
  }));

/** First problem in a failed parse, in Mongolian when we wrote one. */
export const firstIssue = (e: z.ZodError) => {
  const i = e.issues[0];
  return i?.message && /[А-Яа-яӨөҮү]/.test(i.message) ? i.message : `Талбар буруу: ${i?.path.join(".") || "?"}`;
};

/** Postgres errors an admin can act on. */
export const dbMessage = (e: { code?: string; message: string }) =>
  e.code === "23505" ? "Ийм холбоос нэртэй (slug) бялуу аль хэдийн байна" : "Хадгалж чадсангүй: " + e.message;
