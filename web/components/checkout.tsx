"use client";
// Cart page: the cakes with pick-up details, and the order summary with the customer.
import Link from "next/link";
import { useState } from "react";
import { money, photoUrl, pickupDates, srcSetOf } from "@/lib/catalog";
import { useBranch, useCart, useCustomer, usePickup, type Customer } from "@/lib/store";
import { BranchChips, DateTimeChips } from "./pickup";
import { useLang } from "./lang";
import { useToast } from "./toast";
import { useCartLines } from "./cart-sheet";
import { useAvailability } from "./availability";
import { Calendar, Clock, Pin, TrashIcon } from "./icons";
import { InAppNotice, useCarry } from "./in-app";

export function Checkout() {
  useCarry(); // a cart brought over from the Facebook/Instagram browser
  const { lang, t, href } = useLang();
  const toast = useToast();
  const { id: branchId, branch } = useBranch();
  const { date, time } = usePickup();
  const { customer, setCustomer } = useCustomer();
  // Name and phone are filled in right here, next to the order button (no popup, no second tap)
  const [who, setWho] = useState({ name: "", phone: "", phone2: "", email: "" });
  const [filled, setFilled] = useState(false);
  if (!filled && customer) { // saved details arrive after the first paint: fill them in once
    setFilled(true);
    setWho({ name: customer.name, phone: customer.phone, phone2: customer.phone2 ?? "", email: customer.email ?? "" });
  }
  const [whoError, setWhoError] = useState("");
  const [editPickup, setEditPickup] = useState(false);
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
    const c = checkWho(who);
    if (typeof c === "string") { setWhoError(t(c)); document.getElementById("who-name")?.closest("fieldset")?.scrollIntoView({ block: "center" }); return; }
    setWhoError("");
    setCustomer(c);
    setBusy(true);
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ lang, method, cart, branch: branchId, date, time, customer: c }),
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
        problems.push(s?.left ? t(`Энэ салбарт ${s.left} бялуу л үлдсэн. Тоог багасгах эсвэл өөр салбар сонгоно уу`) : t("Энэ салбарын бялуу дууссан. Өөр салбар сонгоно уу"));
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
          {lines.length > 0 && (
            <div className="pickup-confirm">
              <span className="pickup-confirm__label">{t("Бялуугаа эндээс авна")}</span>
              <p className="pickup-confirm__main"><Pin /><b>{t(`${branch.name} салбар`)}</b></p>
              <p className="pickup-confirm__when"><Calendar />{t(dateLabel)}<Clock />{time}</p>
              <button type="button" className="pickup-confirm__change" aria-expanded={editPickup} onClick={() => setEditPickup(!editPickup)}>
                {t(editPickup ? "Хаах" : "Солих")}
              </button>
              {editPickup && <div className="pickup-confirm__edit"><DateTimeChips /><BranchChips /></div>}
            </div>
          )}
          {lines.length > 0 && (
            <fieldset className="who">
              <legend>{t("Захиалагч")}</legend>
              <label>{t("Нэр")}<input id="who-name" type="text" autoComplete="name" maxLength={60} placeholder={t("Таны нэр")}
                value={who.name} onChange={(e) => setWho({ ...who, name: e.target.value })} /></label>
              <label>{t("Утасны дугаар")}<input type="tel" inputMode="numeric" autoComplete="tel" maxLength={8} placeholder={t("8 оронтой дугаар")}
                value={who.phone} onChange={(e) => setWho({ ...who, phone: e.target.value.replace(/\D/g, "") })} /></label>
              <label>{t("Имэйл")}<input type="email" autoComplete="email" inputMode="email" maxLength={200} placeholder={t("Захиалгын баталгаа имэйлээр ирнэ")}
                value={who.email} onChange={(e) => setWho({ ...who, email: e.target.value })} /></label>
              <label><div>{t("Нэмэлт утас")} <span>{t("(заавал биш)")}</span></div><input type="tel" inputMode="numeric" maxLength={8} placeholder={t("8 оронтой дугаар")}
                value={who.phone2} onChange={(e) => setWho({ ...who, phone2: e.target.value.replace(/\D/g, "") })} /></label>
              {whoError && <p className="who__error" role="alert">{whoError}</p>}
            </fieldset>
          )}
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

/** The customer's details as typed, or what is wrong with them (same rules as the details dialog) */
function checkWho(w: { name: string; phone: string; phone2: string; email: string }): Customer | string {
  const name = w.name.trim().slice(0, 60);
  const phone = w.phone.replace(/\D/g, "");
  const phone2 = w.phone2.replace(/\D/g, "");
  const email = w.email.trim().toLowerCase().slice(0, 200);
  if (!name) return "Нэрээ оруулна уу";
  if (phone.length !== 8) return "Утасны дугаар 8 оронтой байна";
  if (phone2 && phone2.length !== 8) return "Нэмэлт утас 8 оронтой байна";
  if (!email) return "Имэйлээ оруулна уу: захиалгын баталгаа очно";
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return "Имэйл хаяг буруу байна";
  return { name, phone, phone2, email };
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
