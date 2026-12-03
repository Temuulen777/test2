"use client";
// "Thank you" page after BYL: waits for the payment to be confirmed, then empties the cart.
import Link from "next/link";
import { useEffect, useState } from "react";
import { branches, money, pickupDates } from "@/lib/catalog";
import { useCart } from "@/lib/store";
import { useLang } from "./lang";

type Order = {
  id: string; status: "pending" | "paid" | "cancelled" | "expired"; total: number;
  branch_id: string; pickup_date: string; pickup_time: string;
  order_items: { cake_name: string; size: number; qty: number }[];
};

export function OrderStatus() {
  const { t, href } = useLang();
  const { setCart } = useCart();
  const [order, setOrder] = useState<Order | null | "missing">(null);

  useEffect(() => {
    const id = new URLSearchParams(location.search).get("id");
    if (!id) { queueMicrotask(() => setOrder("missing")); return; }
    let stop = false, tries = 0;
    const load = async () => {
      const res = await fetch("/api/order?id=" + encodeURIComponent(id)).catch(() => null);
      if (stop) return;
      if (!res?.ok) return setOrder("missing");
      const o = (await res.json()) as Order;
      setOrder(o);
      if (o.status === "paid") setCart({});
      else if (o.status === "pending" && ++tries < 20) setTimeout(load, 3000); // up to a minute
    };
    load();
    return () => { stop = true; };
  }, [setCart]);

  const o = typeof order === "object" ? order : null;
  const title = order === "missing" ? "Захиалга олдсонгүй"
    : !o ? "Ачаалж байна…"
    : o.status === "paid" ? "Захиалга баталгаажлаа. Баярлалаа!"
    : o.status === "pending" ? "Төлбөрийг шалгаж байна…" : "Төлбөр хийгдээгүй байна";

  return (
    <main className="checkout">
      <h1 className="checkout__title">{t(title)}</h1>
      {o && (
        <aside className="summary">
          <h2 className="summary__title">{t("Захиалгын мэдээлэл")}</h2>
          {o.order_items.map((i, k) => (
            <div className="summary__line" key={k}><span>{i.cake_name} · {t(`${i.size} см`)}</span><span>{t(`${i.qty}ш`)}</span></div>
          ))}
          <div className="summary__line"><span>{t("Салбар")}</span><span>{t(branches[o.branch_id]?.name ?? "")}</span></div>
          <div className="summary__line"><span>{t("Өдөр")}</span><span>{t(pickupDates.find((d) => d.value === o.pickup_date)?.label ?? o.pickup_date)}</span></div>
          <div className="summary__line"><span>{t("Цаг")}</span><span>{o.pickup_time}</span></div>
          <div className="summary__line summary__line--total"><span>{t("Нийт дүн")}</span><span>{money(o.total)}₮</span></div>
          {o.status === "paid" && <p className="summary__muted">{t("Бялуугаа авахдаа утасны дугаараа хэлээрэй.")}</p>}
        </aside>
      )}
      <p><Link className="summary__continue" href={href(o && o.status !== "paid" ? "/cart" : "/cakes")}>
        {t(o && o.status !== "paid" ? "Сагс руу буцах" : "Бялуу сонгох")}
      </Link></p>
    </main>
  );
}
