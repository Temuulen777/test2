"use client";
// Cart page: the cakes with pick-up details, and the order summary with the customer.
import Link from "next/link";
import { useState } from "react";
import { money, photoUrl, pickupDates, srcSetOf } from "@/lib/catalog";
import { useBranch, useCart, useCustomer, usePickup } from "@/lib/store";
import { useLang } from "./lang";
import { useToast } from "./toast";
import { useOpenCustomer } from "./chrome";
import { useCartLines } from "./cart-sheet";
import { useAvailability } from "./availability";
import { Calendar, Clock, Pin, TrashIcon } from "./icons";
import { InAppNotice, useCarry } from "./in-app";

export function Checkout() {
  useCarry(); // a cart brought over from the Facebook/Instagram browser
  const { lang, t, href } = useLang();
  const toast = useToast();
  const openCustomer = useOpenCustomer();
  const { id: branchId, branch } = useBranch();
  const { date, time } = usePickup();
  const { customer } = useCustomer();
  const { cart } = useCart();
  const { lines, total, count, setQty } = useCartLines();
  const [busy, setBusy] = useState(false);
  const avail = useAvailability();
  // How to pay: BYL (QPay, banks) or Pocket Zero, which takes 100,000₮ and up
  const [picked, setPicked] = useState<PayMethod>("byl");
  const pocketOk = avail.pocket && total >= POCKET_MIN;
  const method: PayMethod = picked === "pocket" && pocketOk ? "pocket" : "byl";
  const dateLabel = pickupDates.find((d) => d.value === date)!.label;

  const order = async () => {
    if (!customer) return openCustomer();   // details first
    setBusy(true);
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ lang, method, cart, branch: branchId, date, time, customer }),
      });
      const data = (await res.json().catch(() => ({}))) as { url?: string; error?: string };
      if (res.ok && data.url) { location.assign(data.url); return; }   // BYL payment page, or our page with the Pocket QR
      toast(t(data.error || "Төлбөр төлөх алхам удахгүй нэмэгдэнэ"));
      if (res.status === 409) avail.refresh(); // limits changed: show what is left now
    } catch {
      toast(t("Сүлжээний алдаа. Дахин оролдоно уу"));
    }
    setBusy(false);
  };

  // Why this order cannot go through right now (the server checks again)
  const perCake = new Map<number, { name: string; n: number }>();
  for (const l of lines) {
    const p = perCake.get(l.cake.id) ?? { name: l.cake.name, n: 0 };
    p.n += l.n; perCake.set(l.cake.id, p);
  }
  const problems: string[] = [];
  if (lines.length) {
    if (!avail.open) problems.push(t("Урьдчилсан захиалга хаагдсан байна"));
    else {
      const s = avail.slot(branchId, date, time);
      if (s?.closed) problems.push(t("Энэ цагийн захиалга хаагдсан. Өөр цаг сонгоно уу"));
      else if (!avail.takes(branchId, date, time, count))
        problems.push(s?.left ? t(`Энэ цагт ${s.left} бялуу л үлдсэн. Тоог багасгах эсвэл өөр цаг сонгоно уу`) : t("Энэ цаг дүүрсэн. Өөр цаг эсвэл салбар сонгоно уу"));
      for (const [id, p] of perCake) {
        const left = avail.cakeLeft(id);
        if (left != null && p.n > left) problems.push(left ? t(`${p.name} ${left} ширхэг л үлдсэн`) : t(`${p.name} дууссан`));
      }
    }
  }

  return (
    <main className="checkout">
      <h1 className="checkout__title">{t("Сагс")}</h1>
      <div className="checkout__grid">
        <section className="checkout__items" aria-label={t("Сагсан дахь бялуу")}>
          <ul className="order-list">
            {lines.map((l) => (
              <li className="order-item" key={l.key}>
                <img className="order-item__photo" src={photoUrl(l.cake)} srcSet={srcSetOf(l.cake.photo)} sizes="120px" alt={l.cake.name} width={120} height={120} />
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
          {lines.length > 0 && <PayMethods value={method} onPick={setPicked} pocket={avail.pocket} pocketOk={pocketOk} />}
          {lines.length > 0 && <InAppNotice />}
          {problems.length > 0 && (
            <ul className="summary__warn" role="alert">{problems.map((p) => <li key={p}>{p}</li>)}</ul>
          )}
          <button className="summary__order" type="button" disabled={!lines.length || busy || problems.length > 0} onClick={order}>{t("ЗАХИАЛАХ")}</button>
          <Link className="summary__continue" href={href("/cakes")}>{t("ХУДАЛДАН АВАЛТ ҮРГЭЛЖЛҮҮЛЭХ")}</Link>
        </aside>
      </div>
    </main>
  );
}

// How the order can be paid. QPay (and the banks) go through BYL; Pocket Zero has its own connection
// and is open once its keys are set, for orders of 100,000₮ and up. Sono and StorePay come later.
type PayMethod = "byl" | "pocket";
const POCKET_MIN = 100_000;

function PayMethods({ value, onPick, pocket, pocketOk }: { value: PayMethod; onPick: (m: PayMethod) => void; pocket: boolean; pocketOk: boolean }) {
  const { t } = useLang();
  const soon = [
    { id: "sono", logo: <span className="pay__word pay__word--sono">sono</span>, name: "Sono", note: "Хувааж төлөх" },
    ...(pocket ? [] : [{ id: "pocket", logo: <img src="/assets/pocket.png" alt="" width={34} height={32} />, name: "Pocket", note: "Урьдчилгаагүй хувааж төлөх" }]),
    { id: "storepay", logo: <img src="/assets/storepay.jpg" alt="" width={32} height={32} />, name: "StorePay", note: "4 хуваан төлөх" },
  ];
  return (
    <fieldset className="pay">
      <legend className="pay__title">{t("Төлбөрийн хэлбэр")}</legend>
      <label className={"pay__opt" + (value === "byl" ? " is-on" : "")}>
        <input type="radio" name="pay" value="byl" checked={value === "byl"} onChange={() => onPick("byl")} />
        <span className="pay__logo"><span className="pay__word pay__word--qpay">QPay</span></span>
        <span className="pay__text"><b>QPay</b><small>{t("Бүх банкны аппаар")}</small></span>
        <span className="pay__radio" aria-hidden="true" />
      </label>
      {pocket && (
        <label className={"pay__opt" + (value === "pocket" ? " is-on" : "") + (pocketOk ? "" : " is-soon")}>
          <input type="radio" name="pay" value="pocket" checked={value === "pocket"} disabled={!pocketOk} onChange={() => onPick("pocket")} />
          <span className="pay__logo"><img src="/assets/pocket.png" alt="" width={34} height={32} /></span>
          <span className="pay__text"><b>Pocket</b><small>{t(pocketOk ? "Урьдчилгаагүй хувааж төлөх" : "100,000₮-өөс дээш захиалгад")}</small></span>
          <span className="pay__radio" aria-hidden="true" />
        </label>
      )}
      {soon.map((m) => (
        <label className="pay__opt is-soon" key={m.id}>
          <input type="radio" name="pay" value={m.id} disabled />
          <span className="pay__logo">{m.logo}</span>
          <span className="pay__text"><b>{m.name}</b><small>{t(m.note)}</small></span>
          <span className="pay__soon">{t("Удахгүй")}</span>
        </label>
      ))}
    </fieldset>
  );
}
