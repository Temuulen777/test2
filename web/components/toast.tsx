"use client";
// Short messages. Plain ones sit at the bottom ("Link copied", errors); "ok" ones are the green
// bar that slides down from the top when a cake goes into the cart, with a way to the cart.
import Link from "next/link";
import { createContext, useCallback, useContext, useRef, useState } from "react";
import { useLang } from "./lang";

type Kind = "plain" | "ok";
type Show = (text: string, kind?: Kind) => void;
const ToastContext = createContext<Show>(() => {});

const SHOW_MS = 2600;
const OUT_MS = 280; // the slide-out, matches .notif.is-out in globals.css

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const { t, href } = useLang();
  const [msg, setMsg] = useState<{ text: string; kind: Kind; n: number; out: boolean } | null>(null);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  const show = useCallback<Show>((text, kind = "plain") => {
    timers.current.forEach(clearTimeout);
    setMsg((m) => ({ text, kind, n: (m?.n ?? 0) + 1, out: false })); // new n replays the slide-in
    timers.current = [
      setTimeout(() => setMsg((m) => (m ? { ...m, out: true } : m)), SHOW_MS),
      setTimeout(() => setMsg(null), SHOW_MS + OUT_MS),
    ];
  }, []);
  const close = () => {
    timers.current.forEach(clearTimeout);
    setMsg((m) => (m ? { ...m, out: true } : m));
    timers.current = [setTimeout(() => setMsg(null), OUT_MS)];
  };

  return (
    <ToastContext.Provider value={show}>
      {children}
      <div className="toast" role="status" aria-live="polite" hidden={!msg || msg.kind !== "plain"}>{msg?.kind === "plain" && msg.text}</div>
      <div className="notif-wrap" role="status" aria-live="polite">
        {msg?.kind === "ok" && (
          <div key={msg.n} className={"notif" + (msg.out ? " is-out" : "")}>
            <span className="notif__check" aria-hidden="true">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
            </span>
            <span className="notif__text">{msg.text}</span>
            <Link className="notif__link" href={href("/cart")} onClick={close}>{t("Сагс харах")}</Link>
            <button className="notif__close" type="button" aria-label={t("Хаах")} onClick={close}>×</button>
          </div>
        )}
      </div>
    </ToastContext.Provider>
  );
}

export const useToast = () => useContext(ToastContext);
