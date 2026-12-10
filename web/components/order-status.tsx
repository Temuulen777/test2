"use client";
// "Thank you" page after BYL: waits for the payment to be confirmed, then empties the cart.
import Link from "next/link";
import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { branches, money, pickupDates } from "@/lib/catalog";
import { useCart } from "@/lib/store";
import { useLang } from "./lang";

type Order = {
  id: string; status: "pending" | "paid" | "cancelled" | "expired"; total: number;
  branch_id: string; pickup_date: string; pickup_time: string;
  order_items: { cake_name: string; size: number; qty: number }[];
  pocket?: { qr: string; link: string } | null; // Pocket order still waiting: pay with this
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
      // BYL: up to a minute. Pocket: the customer pays in the app, so keep asking for 15 minutes
      else if (o.status === "pending" && ++tries < (o.pocket ? 180 : 20)) setTimeout(load, o.pocket ? 5000 : 3000);
    };
    load();
    return () => { stop = true; };
  }, [setCart]);

  const o = typeof order === "object" ? order : null;
  const title = order === "missing" ? "Захиалга олдсонгүй"
    : !o ? "Ачаалж байна…"
    : o.status === "paid" ? "Захиалга баталгаажлаа. Баярлалаа!"
    : o.status === "pending" ? (o.pocket ? "Pocket-оор төлнө үү" : "Төлбөрийг шалгаж байна…") : "Төлбөр хийгдээгүй байна";

  return (
    <main className="checkout">
      <h1 className="checkout__title">{t(title)}</h1>
      {o?.pocket && <PocketPay qr={o.pocket.qr} link={o.pocket.link} />}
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
          {o.status === "paid" && <p className="summary__muted">{t("Захиалгын баталгааг имэйл рүү тань илгээлээ. Ирээгүй бол Spam хавтсаа шалгаарай.")}</p>}
        </aside>
      )}
      <p><Link className="summary__continue" href={href(o && o.status !== "paid" ? "/cart" : "/cakes")}>
        {t(o && o.status !== "paid" ? "Сагс руу буцах" : "Бялуу сонгох")}
      </Link></p>
    </main>
  );
}

/** Pocket QR to scan from another phone, and a button that opens the Pocket app on this one */
function PocketPay({ qr, link }: { qr: string; link: string }) {
  const { t } = useLang();
  const [svg, setSvg] = useState("");
  useEffect(() => {
    let live = true;
    QRCode.toString(qr, { type: "svg", margin: 0, errorCorrectionLevel: "M" }).then((s) => { if (live) setSvg(s); }).catch(() => {});
    return () => { live = false; };
  }, [qr]);
  return (
    <section className="pocket-pay" aria-label="Pocket">
      <a className="pocket-pay__open" href={link}><img src="/assets/pocket.png" alt="" width={22} height={22} />{t("Pocket апп-аар төлөх")}</a>
      <p>{t("Эсвэл Pocket аппаараа QR кодыг уншуулна уу")}</p>
      {svg && <div className="pocket-pay__qr" role="img" aria-label="Pocket QR" dangerouslySetInnerHTML={{ __html: svg }} />}
      <p>{t("Төлбөр баталгаажмагц энэ хуудас өөрөө шинэчлэгдэнэ.")}</p>
    </section>
  );
}
