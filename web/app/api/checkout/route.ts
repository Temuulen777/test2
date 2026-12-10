// POST /api/checkout — turn the cart into an order and a BYL payment page.
// Prices come from the database on the server; whatever the browser sends about money is ignored.
import { z } from "zod";
import { branches, isBranch, isPickupDate, isTimeSlot, priceOf, slotOn, resolveKey } from "@/lib/catalog";
import { t } from "@/lib/i18n";
import { db } from "@/lib/server/db";
import { loadCakes } from "@/lib/server/cakes";
import { createCheckout } from "@/lib/server/byl";
import { bylTestMode, env, paymentsReady } from "@/lib/server/env";
import { POCKET_MAX, POCKET_MIN, createPocketInvoice, pocketReady } from "@/lib/server/pocket";

const Body = z.object({
  lang: z.enum(["mn", "en"]),
  method: z.enum(["byl", "pocket"]).default("byl"), // QPay & co. through BYL, or Pocket Zero
  cart: z.record(z.string().max(8), z.number().int().min(1).max(99)),
  branch: z.string().refine(isBranch),
  date: z.string().refine(isPickupDate),
  time: z.string().refine(isTimeSlot),
  customer: z.object({
    name: z.string().trim().min(1).max(60),
    phone: z.string().regex(/^\d{8}$/),
    phone2: z.string().regex(/^\d{8}$/).optional().or(z.literal("")),
    email: z.string().trim().toLowerCase().email().max(200), // required: the payment confirmation goes here
  }),
}).refine((o) => isPickupDate(o.date) && slotOn(o.date, o.time)); // that day has that time

const fail = (status: number, mn: string, lang: "mn" | "en" = "mn") => Response.json({ error: t(lang, mn) }, { status });

export async function POST(req: Request) {
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return fail(400, "Захиалгын мэдээлэл буруу байна");
  const o = parsed.data;
  if (!paymentsReady()) return fail(503, "Төлбөр төлөх алхам удахгүй нэмэгдэнэ", o.lang);

  // Price every line here, from the database (never from a cached or fallback list)
  let cakes;
  try { cakes = await loadCakes(); } catch (e) {
    console.error(e);
    return fail(503, "Захиалга үүсгэж чадсангүй. Дахин оролдоно уу", o.lang);
  }
  const lines = Object.entries(o.cart).flatMap(([key, qty]) => {
    const r = resolveKey(cakes, key);
    return r ? [{ cake: r.cake, size: r.size, qty, unit: priceOf(r.cake, r.size) }] : [];
  });
  if (!lines.length) return fail(400, "Сагс хоосон байна", o.lang);
  const total = lines.reduce((s, l) => s + l.unit * l.qty, 0);
  if (o.method === "pocket") {
    if (!pocketReady()) return fail(503, "Pocket-оор төлөх боломж удахгүй нэмэгдэнэ", o.lang);
    if (total < POCKET_MIN) return fail(400, "Pocket-оор 100,000₮-өөс дээш захиалга төлөх боломжтой", o.lang);
    if (total > POCKET_MAX) return fail(400, "Pocket-оор 10,000,000₮ хүртэлх захиалга төлөх боломжтой", o.lang);
  }

  // Checks the order window, the slot's capacity and cake stock, and saves the order — all under one lock
  const sb = db();
  const { data: placed, error } = await sb.rpc("place_order", {
    p: {
      lang: o.lang,
      customer_name: o.customer.name,
      phone: o.customer.phone,
      phone2: o.customer.phone2 || "",
      email: o.customer.email || "",
      branch_id: o.branch,
      pickup_date: o.date,
      pickup_time: o.time,
      total,
      items: lines.map((l) => ({ cake_id: l.cake.id, cake_slug: l.cake.slug, cake_name: l.cake.name, size: l.size, unit_price: l.unit, qty: l.qty })),
    },
  });
  const r = placed as { ok: boolean; id?: string; error?: string; left?: number; cake?: string } | null;
  if (error || !r) {
    console.error("place_order", error);
    return fail(500, "Захиалга үүсгэж чадсангүй. Дахин оролдоно уу", o.lang);
  }
  if (!r.ok) {
    const msg =
      r.error === "closed" ? "Урьдчилсан захиалга хаагдсан байна"
      : r.error === "slot_closed" ? "Энэ цагийн захиалга хаагдсан. Өөр цаг сонгоно уу"
      : r.error === "branch_full" || r.error === "slot_full" ? (r.left ? `Энэ салбарт ${r.left} бялуу л үлдсэн. Тоог багасгах эсвэл өөр салбар сонгоно уу` : "Энэ салбарын бялуу дууссан. Өөр салбар сонгоно уу")
      : r.error === "sold_out" ? (r.left ? `${r.cake} ${r.left} ширхэг л үлдсэн` : `${r.cake} дууссан`)
      : "Захиалга үүсгэж чадсангүй. Дахин оролдоно уу";
    return Response.json({ error: t(o.lang, msg), code: r.error }, { status: 409 });
  }
  const order = { id: r.id! };

  const site = env("SITE_URL") || new URL(req.url).origin;

  if (o.method === "pocket") {
    try {
      const inv = await createPocketInvoice({
        orderId: order.id,
        amount: total,
        info: `Coffee Namu · ${branches[o.branch].name} · ${o.date} ${o.time}`,
        site,
      });
      if (!inv.qr) throw new Error("Pocket: no qr");
      await sb.from("orders").update({ pay_method: "pocket", pocket_invoice_id: inv.id, pocket_qr: inv.qr }).eq("id", order.id);
      return Response.json({ url: `${site}/${o.lang}/order?id=${order.id}`, order: order.id }); // the order page shows the QR
    } catch (e) {
      console.error("pocket invoice", e);
      await sb.from("orders").update({ status: "cancelled" }).eq("id", order.id);
      return fail(502, "Pocket хариу өгсөнгүй. Дахин оролдох эсвэл QPay-ээр төлнө үү", o.lang);
    }
  }
  try {
    const checkout = await createCheckout({
      orderId: order.id,
      successUrl: `${site}/${o.lang}/order?id=${order.id}`,
      cancelUrl: `${site}/${o.lang}/cart`,
      items: bylTestMode()
        ? [{ name: `ТУРШИЛТ (${total.toLocaleString("en-US")}₮ захиалга) · ${branches[o.branch].name} · ${o.date} ${o.time}`, ref: "test", unitAmount: 100, quantity: 1 }]
        : lines.map((l) => ({
          name: `${l.cake.name} ${l.size} см · ${branches[o.branch].name} · ${o.date} ${o.time}`,
          ref: `${l.cake.slug}-${l.size}`,
          unitAmount: l.unit,
          quantity: l.qty,
        })),
    });
    if (!checkout.url) throw new Error("BYL: no url");
    await sb.from("orders").update({ byl_checkout_id: String(checkout.id) }).eq("id", order.id);
    return Response.json({ url: checkout.url, order: order.id });
  } catch (e) {
    console.error("byl checkout", e);
    await sb.from("orders").update({ status: "cancelled" }).eq("id", order.id);
    return fail(502, "Төлбөрийн систем хариу өгсөнгүй. Дахин оролдоно уу", o.lang);
  }
}
