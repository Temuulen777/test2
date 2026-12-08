"use client";
// Cart sheet on the cake page: pick-up card on top, then the cakes, then "Захиалах".
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { money, photoUrl, priceOf, resolveKey, slicesOf, srcSetOf } from "@/lib/catalog";
import { useCakes } from "./catalog";
import { useBranch, useCart, usePickup } from "@/lib/store";
import { useLang } from "./lang";
import { BranchChips, DateTimeChips } from "./pickup";
import { Slices } from "./cake-bits";
import { Calendar, Clock, Pin } from "./icons";

export function useCartLines() {
  const cakes = useCakes();
  const { cart, setCart, count } = useCart();
  const lines = Object.entries(cart).flatMap(([key, n]) => {
    const r = resolveKey(cakes, key);
    return r ? [{ key, n, ...r, unit: priceOf(r.cake, r.size) }] : [];
  });
  const total = lines.reduce((s, l) => s + l.unit * l.n, 0);
  const setQty = (key: string, n: number) => {
    const next = { ...cart };
    if (n <= 0) delete next[key]; else next[key] = n;
    setCart(next);
  };
  return { lines, total, count, setQty };
}

export function CartSheet({ onClose }: { onClose: () => void }) {
  const { t, href } = useLang();
  const router = useRouter();
  const { branch } = useBranch();
  const { date, time } = usePickup();
  const { lines, total, count, setQty } = useCartLines();
  const [editing, setEditing] = useState(false);
  useEffect(() => {
    document.body.classList.add("sheet-open");
    return () => document.body.classList.remove("sheet-open");
  }, []);

  return (
    <div className="sheet" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="sheet__panel" role="dialog" aria-modal="true" aria-labelledby="sheet-title">
        <div className="sheet__top">
          <div className="sheet__head">
            <h2 className="sheet__title" id="sheet-title">{t("Сагсанд")} <span>({count})</span></h2>

            <div className="pickup-card">
              <button className="pickup-card__summary" type="button" aria-expanded={editing} aria-controls="pickup-card-fields" onClick={() => setEditing(!editing)}>
                <span className="pickup-card__label">{t("Очиж авах")}</span>
                <span className="pickup-card__info">
                  <span className="pickup-card__cell"><Pin /><b>{t(branch.name)}</b></span>
                  <span className="pickup-card__cell pickup-card__cell--pill"><Calendar /><b>{date}</b></span>
                  <span className="pickup-card__cell pickup-card__cell--pill"><Clock /><b>{time}</b></span>
                  <img className="pickup-card__chevron" src="/assets/chevron-down.svg" alt="" width={10.9753} height={5.88123} />
                </span>
              </button>
              <div className="pickup-card__fields" id="pickup-card-fields" hidden={!editing}>
                <DateTimeChips />
                <BranchChips />
              </div>
            </div>
          </div>

          <div className="sheet__summary">
            {lines.length ? (
              <>
                {lines.map((l) => (
                  <div className="sheet__line" key={l.key}>
                    <span>{l.cake.name} · {t(`${l.size} см`)}</span><span>{t(`${l.n}ш`)} · {money(l.unit * l.n)}₮</span>
                  </div>
                ))}
                <div className="sheet__line sheet__line--total"><span>{t("Нийт")}</span><span>{money(total)} ₮</span></div>
              </>
            ) : <div className="sheet__empty">{t("Сагс хоосон байна")}</div>}
          </div>
        </div>

        <ul className="sheet__items">
          {lines.map((l) => (
            <li className="bag-item" key={l.key}>
              <div className="bag-item__top">
                <img className="bag-item__photo" src={photoUrl(l.cake)} srcSet={srcSetOf(l.cake.photo)} sizes="80px" alt={l.cake.name} width={80} height={52} />
                <div className="bag-item__text">
                  <span className="cake__meta"><span className="cake__size">{t(`${l.size}см`)}<span>·</span><Slices n={slicesOf(l.size)} /></span></span>
                  <span className="cake__name">{l.cake.name}</span>
                  <span className="cake__price">{money(l.unit)}₮</span>
                </div>
                <div className="bag-item__controls">
                  <button className="bag-item__remove" type="button" aria-label={t("Устгах")} onClick={() => setQty(l.key, 0)}>
                    <img src="/assets/close-small.svg" alt="" width={32} height={32} />
                  </button>
                  <div className="bag-item__qty">
                    <button className="bag-item__minus" type="button" aria-label={t("Хасах")} disabled={l.n <= 1} onClick={() => setQty(l.key, l.n - 1)}>
                      <img src={l.n <= 1 ? "/assets/minus.svg" : "/assets/minus-active.svg"} alt="" width={40} height={40} />
                    </button>
                    <span className="bag-item__count">{l.n}</span>
                    <button className="bag-item__plus" type="button" aria-label={t("Нэмэх")} onClick={() => setQty(l.key, Math.min(99, l.n + 1))}>
                      <img src="/assets/plus.svg" alt="" width={40} height={40} />
                    </button>
                  </div>
                </div>
              </div>
              <div className="bag-item__total">{money(l.unit * l.n)}₮</div>
            </li>
          ))}
        </ul>

        <button className="sheet__order" type="button" disabled={!lines.length} onClick={() => router.push(href("/cart"))}>
          {t("Захиалах")}
        </button>
      </div>
    </div>
  );
}
