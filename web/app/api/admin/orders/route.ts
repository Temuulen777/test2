// GET /api/admin/orders?status=paid|pending|all&branch=1&date=12/30&time=09:00-12:00&q=9911
// Orders with their cakes, newest first. Filters are optional.
import { db } from "@/lib/server/db";
import { guard } from "@/lib/server/admin";
import { isBranch, isPickupDate, isTimeSlot } from "@/lib/catalog";

export async function GET(req: Request) {
  const g = await guard(req);
  if ("res" in g) return g.res;
  const p = new URL(req.url).searchParams;

  let q = db()
    .from("orders")
    .select("id, created_at, status, lang, customer_name, phone, phone2, email, confirmation_sent_at, branch_id, pickup_date, pickup_time, total, byl_checkout_id, paid_at, handed_at, handed_by, order_items(cake_name, size, qty, unit_price)")
    .order("created_at", { ascending: false })
    .limit(2000);

  const status = p.get("status") || "paid";
  if (status !== "all") q = q.eq("status", status === "pending" ? "pending" : status === "cancelled" ? "cancelled" : "paid");
  const branch = p.get("branch");
  if (isBranch(branch)) q = q.eq("branch_id", branch);
  const date = p.get("date");
  if (isPickupDate(date)) q = q.eq("pickup_date", date);
  const time = p.get("time");
  if (isTimeSlot(time)) q = q.eq("pickup_time", time);
  const phone = (p.get("q") || "").replace(/\D/g, "").slice(0, 8);
  if (phone.length >= 3) q = q.or(`phone.like.*${phone}*,phone2.like.*${phone}*`);

  const { data, error } = await q;
  if (error) return Response.json({ error: "Захиалга уншиж чадсангүй: " + error.message }, { status: 500 });
  return Response.json({ orders: data }, { headers: { "Cache-Control": "no-store" } });
}
