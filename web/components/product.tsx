"use client";
// Cake page (laid out like the shop's product page): a full-screen layer with its own top bar,
// the size / day / time choices, quantity, add-to-cart, and the cart sheet.
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createContext, useContext, useEffect, useRef, useState } from "react";
import { cartKey, defaultSize, photoUrl, photosOf, priceOf, srcOf, srcSetOf, tugrik, type Cake, type Size } from "@/lib/catalog";
import { useCart } from "@/lib/store";
import { useLang } from "./lang";
import { useToast } from "./toast";
import { cameFromSite } from "./chrome";
import { CakeBadge, Chips, SizePrice, sizeLabel } from "./cake-bits";
import { useAvailability } from "./availability";
import { BranchChips, DateTimeChips } from "./pickup";
import { CartSheet } from "./cart-sheet";
import { CartIcon, ShareIcon } from "./icons";

// Lets the add-to-cart button open the cart sheet right away (one tap fewer to order)
const OpenSheet = createContext<() => void>(() => {});

export function ProductLayer({ children }: { children: React.ReactNode }) {
  const { t, href } = useLang();
  const router = useRouter();
  const { count } = useCart();
  const [sheet, setSheet] = useState(false);
  const layer = useRef<HTMLElement>(null);
  const backBtn = useRef<HTMLButtonElement>(null);
  const back = () => (cameFromSite() ? router.back() : router.push(href("/cakes")));

  useEffect(() => {
    document.body.classList.add("product-open");
    backBtn.current?.focus({ preventScroll: true });
    return () => document.body.classList.remove("product-open");
  }, []);

  useEffect(() => {
    const esc = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || document.querySelector("dialog[open]")) return;
      if (sheet) setSheet(false); else back();
    };
    document.addEventListener("keydown", esc);
    return () => document.removeEventListener("keydown", esc);
  });

  return (
    <section className="product" ref={layer} aria-labelledby="product-title" data-sheet={sheet || undefined}>
      <div className="product__bar">
        <button ref={backBtn} className="product__back" type="button" aria-label={t("Буцах")} onClick={back}>
          <img src="/assets/chevron.svg" alt="" width={6.33363} height={11.7649} />
        </button>
        <img className="product__logo" src="/assets/namu-logo.png" alt="coffee namu" width={52} height={30} />
        <button className="product__cart" id="product-cart" type="button" aria-label={t("Сагс")} onClick={() => setSheet(true)}>
          <img src="/assets/basket.svg" alt="" width={14} height={16} />
          <span className="cart-button__badge" hidden={count === 0}>{count}</span>
        </button>
      </div>
      <OpenSheet.Provider value={() => setSheet(true)}>{children}</OpenSheet.Provider>
      {sheet && <CartSheet onClose={() => setSheet(false)} />}
    </section>
  );
}

/** Photos of one cake: swipe on a phone, thumbnails and arrows on a computer */
export function ProductGallery({ cake }: { cake: Cake }) {
  const { t } = useLang();
  const photos = photosOf(cake);
  const track = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState(0);
  const go = (i: number) => {
    const el = track.current;
    if (!el) return;
    const k = Math.max(0, Math.min(photos.length - 1, i));
    const smooth = !matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollTo({ left: k * el.clientWidth, behavior: smooth ? "smooth" : "auto" });
  };
  const onScroll = () => {
    const el = track.current;
    if (el && el.clientWidth) setAt(Math.round(el.scrollLeft / el.clientWidth));
  };
  const many = photos.length > 1;

  return (
    <div className="product__gallery">
      <div className="product__stage">
        <div className="product__track" ref={track} onScroll={onScroll} tabIndex={many ? 0 : undefined}
          aria-label={t("Зургууд")} aria-roledescription="carousel"
          onKeyDown={(e) => { if (e.key === "ArrowRight") { e.preventDefault(); go(at + 1); } if (e.key === "ArrowLeft") { e.preventDefault(); go(at - 1); } }}>
          {photos.map((p, i) => (
            <div className="product__slide" key={p + i} aria-roledescription="slide" aria-label={`${i + 1} / ${photos.length}`}>
              <img className="product__photo" src={srcOf(p)} srcSet={srcSetOf(p)} sizes="(min-width: 820px) 560px, 100vw"
                alt={i === 0 ? cake.name : ""} width={1200} height={1600} loading={i === 0 ? undefined : "lazy"}
                fetchPriority={i === 0 ? "high" : undefined} draggable={false} />
            </div>
          ))}
        </div>
        {many && (
          <>
            <button className="product__arrow product__arrow--prev" type="button" aria-label={t("Өмнөх зураг")} disabled={at === 0} onClick={() => go(at - 1)}>‹</button>
            <button className="product__arrow product__arrow--next" type="button" aria-label={t("Дараах зураг")} disabled={at === photos.length - 1} onClick={() => go(at + 1)}>›</button>
            <div className="product__dots" aria-hidden="true">
              {photos.map((p, i) => <span key={p + i} className={i === at ? "is-on" : ""} />)}
            </div>
          </>
        )}
      </div>
      {many && (
        <div className="product__thumbs">
          {photos.map((p, i) => (
            <button key={p + i} className="product__thumb" type="button" aria-current={i === at} aria-label={t(`Зураг ${i + 1}`)} onClick={() => go(i)}>
              <img src={srcOf(p.replace(/^(cake-\d+(?:-\d+)?)\.webp$/, "$1-sm.webp"))} alt="" width={600} height={800} loading="lazy" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/** Title, price, choices, quantity and the add-to-cart button */
export function ProductBuy({ cake, children }: { cake: Cake; children?: React.ReactNode }) {
  const { t } = useLang();
  const toast = useToast();
  const openSheet = useContext(OpenSheet);
  const { add } = useCart();
  const [size, setSize] = useState<Size>(defaultSize(cake));
  const [qty, setQty] = useState(1);
  const { open, cakeLeft } = useAvailability();
  const left = cakeLeft(cake.id);
  const sold = left === 0;
  const max = Math.min(99, left ?? 99);

  const addToCart = () => {
    add(cartKey(cake.id, size), qty);
    const icon = document.getElementById("product-cart");
    icon?.classList.remove("bump"); void icon?.offsetWidth; icon?.classList.add("bump");
  };

  const share = async () => {
    const url = location.href;
    try {
      if (navigator.share) await navigator.share({ title: cake.name + " — Coffee Namu", url });
      else { await navigator.clipboard.writeText(url); toast(t("Холбоос хуулагдлаа")); }
    } catch { /* cancelled */ }
  };

  return (
    <>
      <div className="product__brandrow">
        <span className="product__brand"><img src="/assets/namu-logo.png" alt="" width={35} height={20} />COFFEE NAMU</span>
        <button className="product__share" type="button" aria-label={t("Хуваалцах")} onClick={share}><ShareIcon /></button>
      </div>

      <h1 className="product__title" id="product-title">{cake.name}</h1>
      <p className="product__price">{tugrik(priceOf(cake, size))}</p>

      {children}

      {sold ? <p className="product__note product__note--bad" role="status">{t("Энэ бялуу дууссан")}</p>
        : !open ? <p className="product__note product__note--bad" role="status">{t("Урьдчилсан захиалга хаагдсан байна")}</p>
        : left != null && left <= 10 && <p className="product__note" role="status">{t(`${left} ширхэг үлдсэн`)}</p>}

      {cake.code && <p className="product__code">{t("Бүтээгдэхүүний код:")} <b>{cake.code}</b></p>}

      <div className="product__options">
        <div className="chip-group">
          <span className="chip-group__label">{t("Хэмжээ")}</span>
          <Chips label={t("Хэмжээ")} value={size} onPick={setSize}
            options={cake.sizes.map((s) => ({ value: s, label: t(sizeLabel(s)) }))} />
        </div>
        <DateTimeChips />
        <BranchChips />
      </div>

      <div className="product__actions">
        <div className="qty" role="group" aria-label={t("Тоо ширхэг")}>
          <button className="qty__btn" type="button" aria-label={t("Хасах")} disabled={qty <= 1} onClick={() => setQty(Math.max(1, qty - 1))}>−</button>
          <span className="qty__value">{qty}</span>
          <button className="qty__btn" type="button" aria-label={t("Нэмэх")} disabled={qty >= max} onClick={() => setQty(Math.min(max, qty + 1))}>+</button>
        </div>
        <button className="product__add" type="button" disabled={sold || !open}
          onClick={() => { addToCart(); openSheet(); }}>
          <CartIcon />
          {t("САГСЛАХ")}
        </button>
      </div>
    </>
  );
}

/** The next four cakes in the list */
export function Similar({ cake, cakes }: { cake: Cake; cakes: Cake[] }) {
  const { t, href } = useLang();
  const at = cakes.findIndex((c) => c.id === cake.id);
  const picks = [1, 2, 3, 4].filter((k) => k < cakes.length).map((k) => cakes[(at + k) % cakes.length]);
  if (!picks.length) return null;
  return (
    <section className="similar" aria-labelledby="similar-title">
      <h2 className="similar__title" id="similar-title">{t("Төстэй бүтээгдэхүүн")}</h2>
      <div className="similar__grid">
        {picks.map((c) => (
          <Link key={c.slug} className="similar__card" href={href("/cakes/" + c.slug)} replace>
            <span className="similar__photo">
              <img src={photoUrl(c)} srcSet={srcSetOf(c.photo)} sizes="(min-width: 820px) 220px, 50vw" alt={c.name} width={225} height={344} loading="lazy" />
              <CakeBadge cake={c} />
            </span>
            <span className="similar__name">{c.name}</span>
            <SizePrice cake={c} />
          </Link>
        ))}
      </div>
    </section>
  );
}
