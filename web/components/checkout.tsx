"use client";
// Cart page: the cakes with pick-up details, and the order summary with the customer.
import Link from "next/link";
import { useState } from "react";
import { money, photoUrl, pickupDates } from "@/lib/catalog";
import { useBranch, useCart, useCustomer, usePickup } from "@/lib/store";
import { useLang } from "./lang";
import { useToast } from "./toast";
import { useOpenCustomer } from "./chrome";
import { useCartLines } from "./cart-sheet";
import { Calendar, Clock, Pin, TrashIcon } from "./icons";

export function Checkout() {
  const { lang, t, href } = useLang();
  const toast = useToast();
  const openCustomer = useOpenCustomer();
  const { id: branchId, branch } = useBranch();
  const { date, time } = usePickup();
  const { customer } = useCustomer();
  const { cart } = useCart();
  const { lines, total, count, setQty } = useCartLines();
  const [busy, setBusy] = useState(false);
  const dateLabel = pickupDates.find((d) => d.value === date)!.label;

  const order = async () => {
    if (!customer) return openCustomer();   // details first
    setBusy(true);
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ lang, cart, branch: branchId, date, time, customer }),
      });
      const data = (await res.json().catch(() => ({}))) as { url?: string; error?: string };
      if (res.ok && data.url) { location.assign(data.url); return; }   // BYL payment page
      toast(t(data.error || "Төлбөр төлөх алхам удахгүй нэмэгдэнэ"));
    } catch {
      toast(t("Сүлжээний алдаа. Дахин оролдоно уу"));
    }
    setBusy(false);
  };

  return (
    <main className="checkout">
      <h1 className="checkout__title">{t("Сагс")}</h1>
      <div className="checkout__grid">
        <section className="checkout__items" aria-label={t("Сагсан дахь бялуу")}>
          <ul className="order-list">
            {lines.map((l) => (
              <li className="order-item" key={l.key}>
                <img className="order-item__photo" src={photoUrl(l.cake)} alt={l.cake.name} width={120} height={120} />
                <div className="order-item__info">
                  <h3 className="order-item__name">{l.cake.name}</h3>
                  <p>{t("Хэмжээ:")} <b>{t(`${l.size} см`)}</b></p>
                  <p><Pin />{t("Захиалга очиж авах салбар:")} <b>{t(`${branch.name} салбар`)}</b></p>
                  <p><Calendar />{t("Захиалга очиж авах өдөр:")} <b>{t(dateLabel)}</b></p>
                  <p><Clock />{t("Захиалга очиж авах цаг:")} <b>{time}</b></p>
                  <span className="order-item__unit">{money(l.unit)}₮</span>
                </div>
                <div className="order-item__qty qty" role="group" aria-label={t("Тоо ширхэг")}>
                  <button className="qty__btn" type="button" aria-label={t("Хасах")} disabled={l.n <= 1} onClick={() => setQty(l.key, l.n - 1)}>−</button>
                  <span className="qty__value">{l.n}</span>
                  <button className="qty__btn" type="button" aria-label={t("Нэмэх")} onClick={() => setQty(l.key, Math.min(99, l.n + 1))}>+</button>
                </div>
                <b className="order-item__total">{money(l.unit * l.n)}₮</b>
                <button className="order-item__remove" type="button" aria-label={t(`${l.cake.name} устгах`)} onClick={() => setQty(l.key, 0)}>
                  <TrashIcon />
                </button>
              </li>
            ))}
          </ul>
          <div className="checkout__empty" hidden={lines.length > 0}>
            <p>{t("Сагс хоосон байна")}</p>
            <Link className="checkout__continue" href={href("/cakes")}>{t("Бялуу сонгох")}</Link>
          </div>
        </section>

        <aside className="summary" aria-labelledby="summary-title">
          <h2 className="summary__title" id="summary-title">{t("Захиалгын мэдээлэл")}</h2>
          <div className="summary__line"><span>{t(`Бүтээгдэхүүн (${count})`)}</span><span>{money(total)}₮</span></div>
          <div className="summary__line"><span>{t("Хүргэлт")}</span><span className="summary__muted">{t("Салбараас очиж авна")}</span></div>
          <div className="summary__line summary__line--total"><span>{t("Нийт дүн")}</span><span>{money(total)}₮</span></div>
          <button className={"summary__customer" + (customer ? "" : " is-empty")} type="button" onClick={openCustomer}>
            <span>{t("Захиалагч")}</span>
            <b>{customer ? `${customer.name} · ${customer.phone}` : t("Нэр, утасны дугаараа оруулна уу")}</b>
            <em>{t(customer ? "Засах" : "Нэмэх")}</em>
          </button>
          <button className="summary__order" type="button" disabled={!lines.length || busy} onClick={order}>{t("ЗАХИАЛАХ")}</button>
          <Link className="summary__continue" href={href("/cakes")}>{t("ХУДАЛДАН АВАЛТ ҮРГЭЛЖЛҮҮЛЭХ")}</Link>
        </aside>
      </div>
    </main>
  );
}
