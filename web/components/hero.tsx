"use client";
// Home page hero: text + fanned 3D deck of cakes that take turns in the middle + countdown.
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { photoUrl, priceOf, srcSetOf, tugrik, type Cake } from "@/lib/catalog";
import { useCakes } from "./catalog";
import { useLang } from "./lang";
import { ArrowIcon, Calendar, Clock, Pin } from "./icons";

// Launch cakes in this order; cakes added later follow in menu order
const first = [0, 6, 2, 1, 4, 8, 3, 5, 7];
const rank = (c: Cake) => { const r = first.indexOf(c.id); return r < 0 ? first.length : r; };

function posOf(k: number, active: number, n: number) {
  const off = (k - active + n) % n;
  return off === 0 ? "0" : off === 1 ? "1" : off === n - 1 ? "-1" : off === 2 ? "2" : off === n - 2 ? "-2" : "far";
}

export function Hero() {
  const { t, href } = useLang();
  const all = useCakes();
  const cakes = [...all].sort((a, b) => rank(a) - rank(b)); // stable: ties keep menu order
  const n = cakes.length;
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const [tick, setTick] = useState(0); // restarts the timer after a manual pick
  const hero = useRef<HTMLElement>(null);
  const tag = useRef<HTMLAnchorElement>(null);
  const cake = cakes[active % Math.max(n, 1)];

  // Next cake every 3.2 s
  useEffect(() => {
    if (paused || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (n < 2) return;
    const id = setInterval(() => setActive((a) => (a + 1) % n), 3200);
    return () => clearInterval(id);
  }, [paused, tick, n]);

  // Name tag slides in again for each cake
  useEffect(() => {
    const el = tag.current;
    if (!el) return;
    el.classList.remove("is-in");
    void el.offsetWidth;
    el.classList.add("is-in");
  }, [active]);

  // Tilt toward the cursor
  useEffect(() => {
    const el = hero.current;
    if (!el || matchMedia("(prefers-reduced-motion: reduce)").matches || !matchMedia("(hover: hover)").matches) return;
    const move = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      el.style.setProperty("--mx", ((e.clientX - r.left) / r.width - 0.5).toFixed(3));
      el.style.setProperty("--my", ((e.clientY - r.top) / r.height - 0.5).toFixed(3));
    };
    const leave = () => { el.style.setProperty("--mx", "0"); el.style.setProperty("--my", "0"); };
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerleave", leave);
    return () => { el.removeEventListener("pointermove", move); el.removeEventListener("pointerleave", leave); };
  }, []);

  const pick = (k: number) => { setActive(((k % n) + n) % n); setTick((x) => x + 1); };
  const step = (by: number) => pick(active + by);

  // Drag (finger or mouse) to turn the deck: the deck follows the pointer, every ~70px moves one cake
  const deck = useRef<HTMLDivElement>(null);
  const drag = useRef<{ id: number; x: number; y: number; moved: boolean; done: number } | null>(null);
  const STEP = 70;
  const setDrag = (px: number) => deck.current?.style.setProperty("--drag", String(px));
  const onDown = (e: React.PointerEvent) => {
    if (n < 2 || (e.pointerType === "mouse" && e.button !== 0)) return;
    drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: false, done: 0 };
    setPaused(true);
  };
  const onMove = (e: React.PointerEvent) => {
    const g = drag.current;
    if (!g || g.id !== e.pointerId) return;
    const dx = e.clientX - g.x;
    if (!g.moved) {
      if (Math.abs(dx) < 6) return;
      if (Math.abs(e.clientY - g.y) > Math.abs(dx)) { drag.current = null; setPaused(false); return; } // a page scroll
      g.moved = true;
      deck.current?.setPointerCapture(e.pointerId);
      deck.current?.classList.add("is-dragging");
    }
    const steps = Math.trunc(dx / STEP);
    if (steps !== g.done) { setActive((a) => (((a - (steps - g.done)) % n) + n) % n); g.done = steps; }
    setDrag(dx - steps * STEP);
  };
  const onUp = (e: React.PointerEvent) => {
    const g = drag.current;
    if (!g || g.id !== e.pointerId) return;
    drag.current = null;
    deck.current?.classList.remove("is-dragging");
    const rest = e.clientX - g.x - g.done * STEP;
    if (g.moved && Math.abs(rest) > STEP / 2) setActive((a) => (((a - Math.sign(rest)) % n) + n) % n); // finish a half-made turn
    setDrag(0);
    setTick((x) => x + 1);
    if (e.pointerType !== "mouse") setPaused(false);
    if (g.moved) { // the click that ends a drag must not open a cake
      const stop = (ev: MouseEvent) => { ev.preventDefault(); ev.stopPropagation(); };
      window.addEventListener("click", stop, { capture: true, once: true });
      setTimeout(() => window.removeEventListener("click", stop, { capture: true }), 0);
    }
  };

  // Two-finger sideways swipe on a trackpad
  const wheelAt = useRef(0);
  const onWheel = (e: React.WheelEvent) => {
    if (Math.abs(e.deltaX) < 25 || Math.abs(e.deltaX) < Math.abs(e.deltaY)) return;
    const now = Date.now();
    if (now - wheelAt.current < 450) return;
    wheelAt.current = now;
    step(e.deltaX > 0 ? 1 : -1);
  };
  const d = (s: number) => ({ "--d": `${s}s` }) as React.CSSProperties;

  return (
    <section className="hero" ref={hero} aria-labelledby="hero-title">
      <div className="hero__glow hero__glow--a" aria-hidden="true" />
      <div className="hero__glow hero__glow--b" aria-hidden="true" />
      <div className="hero__glow hero__glow--c" aria-hidden="true" />

      <div className="hero__inner">
        <div className="hero__text">
          <span className="hero__eyebrow" style={d(0.05)}>
            <span className="hero__eyebrow-dot" aria-hidden="true" />
            {t("Шинэ жилийн урьдчилсан захиалга эхэллээ")}
          </span>

          <h1 className="hero__title" id="hero-title">
            <span className="hero__line" style={d(0.15)}><span>{t("Баярын ширээгээ")}</span></span>
            <span className="hero__line" style={d(0.27)}><span><em className="hero__accent">{t("амтат бялуугаар")}</em></span></span>
            <span className="hero__line" style={d(0.39)}><span>{t("чимээрэй")}</span></span>
          </h1>

          <p className="hero__lead" style={d(0.5)}>
            {t("Coffee Namu-гийн 9 төрлийн баярын бялууг урьдчилан захиалаад")}{" "}
            <b>{t("12-р сарын 30, 31")}</b>{t("-нд өөрт ойр салбараасаа очиж аваарай.")}
          </p>

          {/* Buttons, facts and countdown: one block as wide as the facts row (on phones it falls apart into the column) */}
          <div className="hero__bottom" style={d(0.6)}>
            <div className="hero__cta" style={d(0.6)}>
              <Link className="hero__btn hero__btn--primary" href={href("/cakes?pick=1")}>
                {t("Захиалга")}
                <ArrowIcon />
              </Link>
              <Link className="hero__btn hero__btn--glass" href={href("/cakes")}>{t("Бялуунуудыг үзэх")}</Link>
            </div>

            <ul className="hero__facts" style={d(0.7)}>
              <li><Calendar />12/30 · 12/31</li>
              <li><Clock />09:00 – 19:00</li>
              <li><Pin />{t("8 салбар")}</li>
            </ul>

            <Countdown style={d(0.8)} />
          </div>
        </div>

        <div className="hero__stage" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
          <div className="hero__deck" ref={deck} onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}
            onWheel={onWheel} onDragStart={(e) => e.preventDefault()}
            onKeyDown={(e) => { if (e.key === "ArrowRight") { e.preventDefault(); step(1); } if (e.key === "ArrowLeft") { e.preventDefault(); step(-1); } }}>
            {cakes.map((c, k) => {
              const pos = posOf(k, active, n);
              return (
                <Link key={c.id} className="hero__card" href={href("/cakes/" + c.slug)} data-pos={pos}
                  aria-label={c.name} tabIndex={pos === "0" ? 0 : -1}
                  onClick={(e) => { if (pos !== "0") { e.preventDefault(); pick(k); } }}>
                  <span className="hero__card-float">
                    <img src={photoUrl(c)} srcSet={srcSetOf(c.photo)} sizes="260px" alt="" width={225} height={344} loading={k > 2 ? "lazy" : undefined} draggable={false} />
                  </span>
                </Link>
              );
            })}
          </div>

          <div className="hero__stamp" aria-hidden="true">
            <svg viewBox="0 0 120 120" width="120" height="120">
              <defs><path id="stamp-circle" d="M60,60 m-46,0 a46,46 0 1,1 92,0 a46,46 0 1,1 -92,0" /></defs>
              <text><textPath href="#stamp-circle">PRE-ORDER · 12.30 — 12.31 · PRE-ORDER · 12.30 — 12.31 ·</textPath></text>
            </svg>
            <img src="/assets/favicon.png" alt="" width={40} height={40} />
          </div>

          {cake && <Link className="hero__tag" ref={tag} href={href("/cakes/" + cake.slug)}>
            <span className="hero__tag-name">{cake.name}</span>
            <span className="hero__tag-price">
              {cake.sizes.map((s) => <span key={s}>{t(`${s}см`)} <b>{tugrik(priceOf(cake, s))}</b></span>)}
            </span>
          </Link>}

          {n > 1 && <>
            <button className="hero__nav hero__nav--prev" type="button" aria-label={t("Өмнөх бялуу")} onClick={() => step(-1)}>‹</button>
            <button className="hero__nav hero__nav--next" type="button" aria-label={t("Дараах бялуу")} onClick={() => step(1)}>›</button>
          </>}

          <div className="hero__dots" role="tablist" aria-label={t("Бялуу сонгох")}>
            {cakes.map((c, k) => (
              <button key={c.id} type="button" role="tab" aria-label={c.name} aria-selected={k === active} onClick={() => pick(k)} />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

// ---- Time left until pick-up starts (Dec 30, 09:00) ----
function Countdown({ style }: { style: React.CSSProperties }) {
  const { t } = useLang();
  const [left, setLeft] = useState<{ d: number; h: number; m: number; s: number } | "open" | "over" | null>(null);

  useEffect(() => {
    const year = new Date().getFullYear();
    const start = new Date(year, 11, 30, 9, 0, 0).getTime();
    const end = new Date(year, 11, 31, 17, 0, 0).getTime();
    const run = () => {
      const now = Date.now();
      if (now >= end) return setLeft("over");
      if (now >= start) return setLeft("open");
      let x = Math.floor((start - now) / 1000);
      const d = Math.floor(x / 86400); x %= 86400;
      const h = Math.floor(x / 3600); x %= 3600;
      setLeft({ d, h, m: Math.floor(x / 60), s: x % 60 });
    };
    run();
    const id = setInterval(run, 1000);
    return () => clearInterval(id);
  }, []);

  const pad = (v = 0) => String(v).padStart(2, "0");
  const v = typeof left === "object" ? left : null;
  const label = left === "over" ? "Энэ жилийн захиалга дууслаа. Баярлалаа!"
    : left === "open" ? "Бялуугаа авах өдөр боллоо — 17:00 хүртэл" : "Бялуугаа авах хүртэл";
  return (
    <div className="hero__countdown" style={style} aria-live="off">
      <span className="hero__countdown-label">{t(label)}</span>
      <div className="hero__countdown-grid" hidden={left === "open" || left === "over"}>
        <span><b>{pad(v?.d)}</b>{t("өдөр")}</span>
        <span><b>{pad(v?.h)}</b>{t("цаг")}</span>
        <span><b>{pad(v?.m)}</b>{t("минут")}</span>
        <span><b>{pad(v?.s)}</b>{t("секунд")}</span>
      </div>
    </div>
  );
}
