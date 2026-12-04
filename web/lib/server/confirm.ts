import "server-only";
// Order confirmation e-mail, sent once after payment (Cloudflare Email Service).
// Called from the BYL webhook and, as a fallback, from the thank-you page's status check.
// The row is claimed first (confirmation_sent_at), so two callers never send twice.
import { branchMapUrl, branches, pickupDates } from "@/lib/catalog";
import { t } from "@/lib/i18n";
import { db } from "./db";
import { env } from "./env";
import { sendMail } from "./mail";

type Row = {
  id: string; lang: "mn" | "en"; email: string; customer_name: string; phone: string;
  branch_id: string; pickup_date: string; pickup_time: string; total: number;
  order_items: { cake_name: string; size: number; qty: number; unit_price: number }[];
};

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
const money = (n: number) => n.toLocaleString("en-US") + "₮";

export async function sendConfirmation(orderId: string) {
  const sb = db();
  const now = new Date().toISOString();
  const { data: o, error } = await sb
    .from("orders")
    .update({ confirmation_sent_at: now })
    .eq("id", orderId)
    .eq("status", "paid")
    .not("email", "is", null)
    .is("confirmation_sent_at", null)
    .select("id, lang, email, customer_name, phone, branch_id, pickup_date, pickup_time, total, order_items(cake_name, size, qty, unit_price)")
    .maybeSingle();
  if (error) { console.error("confirm claim", error); return; }
  if (!o) return; // no e-mail, not paid, or already sent

  const r = o as Row;
  try {
    await sendMail({ to: r.email, ...message(r) });
  } catch (e) {
    console.error("confirm mail", (e as { code?: string }).code, (e as Error).message);
    await sb.from("orders").update({ confirmation_sent_at: null }).eq("id", r.id).eq("confirmation_sent_at", now); // let a later call retry
  }
}

function message(o: Row) {
  const L = o.lang === "en" ? "en" : "mn";
  const tr = (s: string) => t(L, s);
  const b = branches[o.branch_id];
  const branch = b ? `${tr(b.name)} — ${tr(b.address)}` : o.branch_id;
  const day = tr(pickupDates.find((d) => d.value === o.pickup_date)?.label ?? o.pickup_date);
  const no = o.id.slice(0, 8).toUpperCase();
  const link = `${env("SITE_URL") || "https://nomadd.space"}/${L}/order?id=${o.id}`;
  const items = o.order_items.map((i) => ({ text: `${i.cake_name} · ${i.size} ${L === "en" ? "cm" : "см"} × ${i.qty}`, sum: money(i.unit_price * i.qty) }));

  const s = L === "en"
    ? {
      subject: `Coffee Namu — your order #${no} is confirmed`,
      hi: `Hello ${o.customer_name}, thank you! Your payment went through and your cake order is confirmed.`,
      where: "Pick up at", when: "Day and time", total: "Total", order: "Order",
      phone: `Bring the phone number you ordered with (${o.phone}).`,
      rules: "Please come at your time slot; the time cannot be changed. You'll get your e-barimt at the branch. There is no delivery.",
      view: "View order", help: "Questions: 7772-4422", map: "Map",
    }
    : {
      subject: `Coffee Namu — таны #${no} захиалга баталгаажлаа`,
      hi: `Сайн байна уу, ${o.customer_name}! Төлбөр амжилттай төлөгдөж, бялууны захиалга тань баталгаажлаа. Баярлалаа!`,
      where: "Очиж авах салбар", when: "Өдөр, цаг", total: "Нийт", order: "Захиалга",
      phone: `Захиалгаа бүртгүүлсэн утасны дугаараараа (${o.phone}) хүлээн авна.`,
      rules: "Товлосон цагтаа ирнэ үү, цагийг өөрчлөх боломжгүй. E-barimt-аа салбараас авна. Хүргэлтийн үйлчилгээ байхгүй.",
      view: "Захиалга харах", help: "Лавлах утас: 7772-4422", map: "Газрын зураг",
    };

  const text = [
    s.hi, "",
    `${s.order}: #${no}`,
    ...items.map((i) => `• ${i.text} — ${i.sum}`),
    `${s.total}: ${money(o.total)}`, "",
    `${s.where}: ${branch}`,
    `${s.when}: ${day}, ${o.pickup_time}`, "",
    s.phone, s.rules, "",
    `${s.view}: ${link}`,
    s.help,
  ].join("\n");

  const html = `<div style="font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;max-width:520px;margin:0 auto;padding:24px;color:#1d1d1f;line-height:1.5">
  <h2 style="margin:0 0 12px">Coffee Namu</h2>
  <p style="margin:0 0 20px">${esc(s.hi)}</p>
  <table style="width:100%;border-collapse:collapse;margin:0 0 16px">
    <tr><td colspan="2" style="color:#6b6b70;font-size:13px;padding:0 0 6px">${esc(s.order)} #${no}</td></tr>
    ${items.map((i) => `<tr><td style="padding:6px 0;border-top:1px solid #eee">${esc(i.text)}</td><td style="padding:6px 0;border-top:1px solid #eee;text-align:right;white-space:nowrap">${i.sum}</td></tr>`).join("")}
    <tr><td style="padding:8px 0;border-top:2px solid #1d1d1f;font-weight:700">${esc(s.total)}</td><td style="padding:8px 0;border-top:2px solid #1d1d1f;text-align:right;font-weight:700">${money(o.total)}</td></tr>
  </table>
  <div style="background:#f6f6f4;border-radius:12px;padding:14px 16px;margin:0 0 16px">
    <p style="margin:0 0 6px"><b>${esc(s.where)}:</b> ${esc(branch)}${b ? ` · <a href="${esc(branchMapUrl(b))}" style="color:#b5232f">${esc(s.map)}</a>` : ""}</p>
    <p style="margin:0"><b>${esc(s.when)}:</b> ${esc(day)}, ${esc(o.pickup_time)}</p>
  </div>
  <p style="margin:0 0 8px">${esc(s.phone)}</p>
  <p style="margin:0 0 20px;color:#6b6b70;font-size:14px">${esc(s.rules)}</p>
  <p style="margin:0 0 20px"><a href="${esc(link)}" style="display:inline-block;background:#b5232f;color:#fff;text-decoration:none;padding:12px 20px;border-radius:10px;font-weight:600">${esc(s.view)}</a></p>
  <p style="margin:0;color:#6b6b70;font-size:13px">${esc(s.help)}</p>
</div>`;

  return { subject: s.subject, text, html };
}
