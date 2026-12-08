"use client";
// The frame around every page: corner logo, pinned glass navigation, New Year switch + snow,
// customer dialog (with Settings), and the scroll reveal.
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createContext, useContext, useEffect, useRef, useState } from "react";
import { useCart, useCustomer, useFlag } from "@/lib/store";
import { createSnow } from "@/lib/snow";
import { startReveal } from "@/lib/reveal";
import { useLang } from "./lang";
import { BackIcon, BagIcon, CakeIcon, GearIcon, HomeIcon, LocationIcon, PersonIcon } from "./icons";

// ---- Customer dialog: open it from anywhere (the checkout asks for it) ----
const CustomerContext = createContext<() => void>(() => {});

// True once the visitor has moved between pages here, so "back" can go back instead of leaving the site
let movedInSite = false;
export const cameFromSite = () => movedInSite;
function useTrackMoves() {
  const path = usePathname();
  const first = useRef(path);
  useEffect(() => { if (path !== first.current) movedInSite = true; }, [path]);
}
export const useOpenCustomer = () => useContext(CustomerContext);

export function SiteChrome({ children }: { children: React.ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [view, setView] = useState<"form" | "settings">("form");
  const [openCount, setOpenCount] = useState(0); // new form values each time it opens
  const open = () => {
    setView("form");
    setOpenCount((n) => n + 1);
    dialog.current?.showModal();
  };

  useEffect(() => startReveal(), []);
  useTrackMoves();

  return (
    <CustomerContext.Provider value={open}>
      <CornerLogo />
      <GlassNav onCustomer={open} />
      {children}
      <FestiveToggle />
      <dialog
        ref={dialog}
        className="customer-dialog"
        aria-labelledby="customer-title"
        onClick={(e) => { if (e.target === e.currentTarget) dialog.current?.close(); }}
      >
        {view === "form" ? (
          <CustomerForm key={openCount} onClose={() => dialog.current?.close()} onSettings={() => setView("settings")} />
        ) : (
          <Settings onBack={() => setView("form")} onClose={() => dialog.current?.close()} />
        )}
      </dialog>
    </CustomerContext.Provider>
  );
}

function CornerLogo() {
  const { t, href } = useLang();
  return (
    <Link className="site-logo" href={href("/cakes")} aria-label={t("Coffee Namu — нүүр")}>
      <img src="/assets/namu-logo.png" alt="coffee namu" width={67} height={39} />
    </Link>
  );
}

function GlassNav({ onCustomer }: { onCustomer: () => void }) {
  const { t, href } = useLang();
  const path = usePathname();
  const { count } = useCart();
  const { customer } = useCustomer();
  const here = (p: string) => (path === href(p) ? ("page" as const) : undefined);
  return (
    <nav className="glass-nav" aria-label={t("Үндсэн цэс")}>
      <div className="glass-nav__links">
        <Link href={href("/")} aria-current={here("/")}><HomeIcon size={20} /><span>{t("Нүүр")}</span></Link>
        <Link href={href("/cakes")} aria-current={here("/cakes")}><CakeIcon size={20} /><span>{t("Бялуу")}</span></Link>
        <Link href={href("/locations")} aria-current={here("/locations")}><LocationIcon size={20} /><span>{t("Байршил")}</span></Link>
      </div>
      <div className="glass-nav__end">
        <Link className="glass-nav__icon" href={href("/cart")} aria-label={t("Сагс")} title={t("Сагс")} aria-current={here("/cart")}>
          <BagIcon />
          <span className="glass-nav__badge" hidden={count === 0}>{count}</span>
        </Link>
        <button className="glass-nav__icon" type="button" onClick={onCustomer}
          aria-label={t("Захиалагчийн мэдээлэл")} title={t("Захиалагчийн мэдээлэл")}>
          <PersonIcon />
          <span className="glass-nav__dot" hidden={!customer} />
        </button>
      </div>
    </nav>
  );
}

function FestiveToggle() {
  const { t } = useLang();
  const [on, setOn] = useFlag("namu-festive");
  const canvas = useRef<HTMLCanvasElement>(null);
  const snow = useRef<ReturnType<typeof createSnow>>(null);

  useEffect(() => {
    snow.current = createSnow(canvas.current!);
    return () => snow.current?.destroy();
  }, []);
  useEffect(() => {
    document.documentElement.classList.toggle("festive", on);
    if (on) snow.current?.start(); else snow.current?.stop();
  }, [on]);

  return (
    <>
      <button type="button" className="theme-toggle" aria-pressed={on} onClick={() => setOn(!on)}
        title={t(on ? "Энгийн загвар руу буцах" : "Шинэ жилийн загвар асаах")}>
        <span className="theme-toggle__label">{t("🎄 Шинэ жил")}</span>
        <span className="theme-toggle__switch" aria-hidden="true" />
      </button>
      <canvas ref={canvas} className="snow-canvas" aria-hidden="true" hidden />
    </>
  );
}

function CustomerForm({ onClose, onSettings }: { onClose: () => void; onSettings: () => void }) {
  const { t } = useLang();
  const { customer, setCustomer } = useCustomer();
  const [error, setError] = useState("");

  const submit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const name = String(f.get("name") || "").trim().slice(0, 60);
    const phone = String(f.get("phone") || "").replace(/\D/g, "");
    const phone2 = String(f.get("phone2") || "").replace(/\D/g, "");
    const email = String(f.get("email") || "").trim().toLowerCase().slice(0, 200);
    const msg = !name ? "Нэрээ оруулна уу"
      : phone.length !== 8 ? "Утасны дугаар 8 оронтой байна"
      : phone2 && phone2.length !== 8 ? "Нэмэлт утас 8 оронтой байна"
      : email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) ? "Имэйл хаяг буруу байна" : "";
    if (msg) return setError(t(msg));
    setCustomer({ name, phone, phone2, email });
    onClose();
  };

  return (
    <form className="customer-form" noValidate onSubmit={submit}>
      <div className="customer-form__head">
        <h2 id="customer-title">{t("Захиалагчийн мэдээлэл")}</h2>
        <button type="button" className="customer-form__gear" aria-label={t("Тохиргоо")} title={t("Тохиргоо")} onClick={onSettings}>
          <GearIcon />
        </button>
      </div>
      <p className="customer-form__note">{t("Захиалгаа энэ утасны дугаараар хүлээн авна.")}</p>
      <label>{t("Нэр")}<input name="name" type="text" autoComplete="name" required placeholder={t("Таны нэр")} defaultValue={customer?.name} /></label>
      <label>{t("Утасны дугаар")}<input name="phone" type="tel" inputMode="numeric" autoComplete="tel" required placeholder={t("8 оронтой дугаар")} pattern="[0-9]{8}" maxLength={8} defaultValue={customer?.phone} /></label>
      <label>{t("Нэмэлт утас")} <span>{t("(заавал биш)")}</span><input name="phone2" type="tel" inputMode="numeric" placeholder={t("8 оронтой дугаар")} pattern="[0-9]{8}" maxLength={8} defaultValue={customer?.phone2} /></label>
      <label>{t("Имэйл")} <span>{t("(заавал биш)")}</span><input name="email" type="email" autoComplete="email" maxLength={200} placeholder={t("Захиалгын баталгаа имэйлээр ирнэ")} defaultValue={customer?.email} /></label>
      <p className="customer-form__error" hidden={!error}>{error}</p>
      <div className="customer-form__actions">
        <button type="button" className="customer-form__cancel" onClick={onClose}>{t("Болих")}</button>
        <button type="submit" className="customer-form__save">{t("Хадгалах")}</button>
      </div>
    </form>
  );
}

function Settings({ onBack, onClose }: { onBack: () => void; onClose: () => void }) {
  const { lang, t } = useLang();
  const router = useRouter();
  const path = usePathname();
  const [dark, setDark] = useFlag("namu-dark");
  const switchRef = useRef<HTMLButtonElement>(null);
  useEffect(() => switchRef.current?.focus(), []);
  useEffect(() => { document.documentElement.classList.toggle("dark", dark); }, [dark]);

  const pick = (to: "mn" | "en") => {
    if (to === lang) return;
    onClose();
    router.push(path.replace(/^\/(mn|en)(?=\/|$)/, "/" + to) + location.hash);
  };

  return (
    <div className="settings">
      <div className="customer-form__head">
        <button type="button" className="customer-form__gear settings__back" aria-label={t("Буцах")} title={t("Буцах")} onClick={onBack}>
          <BackIcon />
        </button>
        <h2>{t("Тохиргоо")}</h2>
      </div>
      <div className="settings__row">
        <span>{t("Харанхуй горим")}</span>
        <button ref={switchRef} type="button" className="settings__switch" role="switch" aria-checked={dark}
          aria-label={t("Харанхуй горим")} onClick={() => setDark(!dark)} />
      </div>
      <div className="settings__row">
        <span>{t("Хэл")}</span>
        <div className="settings__seg" role="radiogroup" aria-label={t("Хэл")}>
          <button type="button" role="radio" aria-checked={lang === "mn"} onClick={() => pick("mn")}>Монгол</button>
          <button type="button" role="radio" aria-checked={lang === "en"} onClick={() => pick("en")}>English</button>
        </div>
      </div>
      <div className="customer-form__actions">
        <button type="button" className="customer-form__save settings__close" onClick={onClose}>{t("Хаах")}</button>
      </div>
    </div>
  );
}
