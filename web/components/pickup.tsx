"use client";
// Where and when the cake is picked up: branch dropdown (cake list) and chip rows (product page, cart sheet).
import { useEffect, useRef, useState } from "react";
import { branchOrder, branches, pickupDates, slotsOf } from "@/lib/catalog";
import { useBranch, usePickup } from "@/lib/store";
import { useLang } from "./lang";
import { Chips } from "./cake-bits";
import { useAvailability } from "./availability";
import { Calendar, Clock, Pin } from "./icons";

/** Header dropdown "Очиж авах: IC Tower 2 давхарт ▾" */
export function BranchPicker() {
  const { t } = useLang();
  const { id, branch, setBranch } = useBranch();
  const [open, setOpen] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);
  const btn = useRef<HTMLButtonElement>(null);
  const asked = useRef(false); // came from the hero's "Салбараа сонгох": show the cakes after the pick

  // A link like /cakes?branch=3 picks that branch; /cakes?pick=1 opens the list to choose one
  useEffect(() => {
    const q = new URLSearchParams(location.search);
    const fromUrl = q.get("branch");
    if (fromUrl) setBranch(fromUrl);
    if (q.get("pick")) {
      asked.current = true;
      history.replaceState(history.state, "", location.pathname); // a reload should not reopen it
      const id = setTimeout(() => {
        setOpen(true);
        requestAnimationFrame(() => wrap.current?.querySelector<HTMLButtonElement>('[aria-selected="true"]')?.focus({ preventScroll: true }));
      }, 50);
      return () => clearTimeout(id);
    }
  }, [setBranch]);

  const pick = (bid: string) => {
    setBranch(bid);
    setOpen(false);
    btn.current?.focus({ preventScroll: true });
    if (asked.current) {
      asked.current = false;
      const list = document.querySelector(".cake-rows");
      const smooth = !matchMedia("(prefers-reduced-motion: reduce)").matches;
      list?.scrollIntoView({ behavior: smooth ? "smooth" : "auto", block: "start" });
    }
  };

  useEffect(() => {
    if (!open) return;
    const away = (e: MouseEvent) => { if (!wrap.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") { setOpen(false); btn.current?.focus(); } };
    document.addEventListener("click", away);
    document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("click", away); document.removeEventListener("keydown", esc); };
  }, [open]);

  return (
    <div className="pickup-wrap" ref={wrap}>
      <button ref={btn} className="pickup" type="button" aria-haspopup="listbox" aria-expanded={open} onClick={() => setOpen(!open)}>
        <span className="pickup__label">{t("Очиж авах")}</span>
        <span className="pickup__branch">
          <Pin />
          <span className="pickup__name"><b>{t(branch.name)}</b><span>{t(branch.floor)}</span></span>
          <img className="pickup__chevron" src="/assets/chevron.svg" alt="" width={6.33363} height={11.7649} />
        </span>
      </button>
      <ul className="pickup__menu" role="listbox" hidden={!open}>
        {branchOrder.map((bid) => {
          const b = branches[bid];
          return (
            <li key={bid}>
              <button className="pickup__option" type="button" role="option" aria-selected={bid === id}
                onClick={() => pick(bid)}>
                <span className="pickup__option-name"><Pin /><b>{t(b.name)}</b>{b.floor && <span>{t(b.floor)}</span>}</span>
                {b.desc && <span className="pickup__option-desc">{t(b.desc)}</span>}
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** The branch is chosen once, at the start (cake list). Here it is one line, "Солих" opens the cards. */
export function BranchChips() {
  const { t } = useLang();
  const { id, branch, setBranch } = useBranch();
  const { branchLeft } = useAvailability();
  const [open, setOpen] = useState(false);
  const left = branchLeft(id);
  return (
    <div className="chip-group">
      <span className="chip-group__label"><Pin />{t("Захиалга очиж авах салбар")}</span>
      <div className="branch-now">
        <span className="branch-now__text"><b>{t(branch.name)} {t("салбар")}</b>{branch.address && <span>{t(branch.address)}</span>}
          {left === 0 ? <em className="branch-left branch-left--out">{t("Энэ салбарын бялуу дууссан. Өөр салбар сонгоно уу")}</em>
            : left != null && left <= 10 && <em className="branch-left">{t(`Энэ салбарт ${left} бялуу үлдсэн`)}</em>}</span>
        <button className="branch-now__change" type="button" aria-expanded={open} onClick={() => setOpen(!open)}>{t(open ? "Хаах" : "Солих")}</button>
      </div>
      {open && (
        <div className="branch-opts" role="radiogroup" aria-label={t("Салбар")}>
          {branchOrder.map((bid) => {
            const b = branches[bid];
            const n = branchLeft(bid);
            return (
              <button key={bid} className="branch-opt" type="button" role="radio" aria-checked={bid === id} disabled={n === 0}
                onClick={() => { setBranch(bid); setOpen(false); }}>
                <span className="branch-opt__dot" aria-hidden="true" />
                <span className="branch-opt__text">
                  <b>{t(b.name)}{n === 0 ? <small className="branch-left branch-left--out"> · {t("дууссан")}</small> : n != null && n <= 10 && <small className="branch-left"> · {t(`${n} үлдсэн`)}</small>}</b>
                  {b.address && <span>{t(b.address)}</span>}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function DateTimeChips() {
  const { t } = useLang();
  const { date, time, setPickup } = usePickup();
  const { id: branch } = useBranch();
  const { slot, takes } = useAvailability();
  // A short word under a time that cannot be picked, or is nearly full
  const note = (d: string, s: string) => {
    const x = slot(branch, d, s);
    if (!takes(branch, d, s)) return t(x && !x.closed ? "дүүрсэн" : "хаагдсан");
    return undefined;
  };
  return (
    <>
      <div className="chip-group">
        <span className="chip-group__label"><Calendar />{t("Захиалга очиж авах өдөр")}</span>
        <Chips label={t("Өдөр")} value={date} onPick={(v) => setPickup({ date: v })}
          options={pickupDates.map((d) => ({ value: d.value, label: t(d.label), disabled: !slotsOf(d.value).some((s) => takes(branch, d.value, s)) }))} />
      </div>
      <div className="chip-group">
        <span className="chip-group__label"><Clock />{t("Захиалга очиж авах цаг")}</span>
        <Chips label={t("Цаг")} value={time} onPick={(v) => setPickup({ time: v })}
          options={slotsOf(date).map((s) => ({ value: s, label: s, disabled: !takes(branch, date, s), note: note(date, s) }))} />
      </div>
    </>
  );
}
