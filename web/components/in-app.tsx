"use client";
// Facebook, Messenger, Instagram … open links in their own browser, and that browser will not
// let the BYL page jump into a bank app. On the cart page we say so and offer the same cart in
// the phone's real browser: the link carries the cart, branch and pick-up time (not the customer).
import { useEffect, useSyncExternalStore } from "react";
import { write } from "@/lib/store";
import { useLang } from "./lang";
import { useToast } from "./toast";

const IN_APP = /FBAN|FBAV|FB_IAB|FBIOS|Messenger|Instagram|Line\/|KAKAOTALK|TikTok|musical_ly|Snapchat|Twitter/i;
const CARRIED = ["namu-cart", "namu-branch", "namu-pickup"] as const;

const enc = (s: string) => btoa(unescape(encodeURIComponent(s))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const dec = (s: string) => decodeURIComponent(escape(atob(s.replace(/-/g, "+").replace(/_/g, "/"))));

/** Puts back what a ?carry= link brought from the in-app browser, then drops it from the address. */
export function useCarry() {
  useEffect(() => {
    const u = new URL(location.href);
    const c = u.searchParams.get("carry");
    if (!c) return;
    try {
      const data = JSON.parse(dec(c)) as Record<string, unknown>;
      for (const k of CARRIED) if (typeof data[k] === "string") write(k, data[k] as string);
    } catch { /* a broken link: keep what this browser has */ }
    u.searchParams.delete("carry");
    history.replaceState(history.state, "", u.pathname + u.search + u.hash);
  }, []);
}

const noop = () => () => {};
/** "" in a normal browser (and on the server); otherwise which phone the in-app browser runs on */
function whichBrowser(): "" | "ios" | "android" | "other" {
  const ua = navigator.userAgent;
  if (!IN_APP.test(ua)) return "";
  return /iPhone|iPad|iPod/i.test(ua) ? "ios" : /Android/i.test(ua) ? "android" : "other";
}

export function InAppNotice() {
  const { t } = useLang();
  const toast = useToast();
  const os = useSyncExternalStore(noop, whichBrowser, () => "");
  if (!os) return null;

  const link = () => {
    const data: Record<string, string> = {};
    for (const k of CARRIED) { try { const v = localStorage.getItem(k); if (v) data[k] = v; } catch { /* */ } }
    const u = new URL(location.href);
    u.search = ""; u.hash = "";
    u.searchParams.set("carry", enc(JSON.stringify(data)));
    return u.toString();
  };
  const copy = async () => {
    const l = link();
    try { await navigator.clipboard.writeText(l); toast(t("Линк хуулагдлаа. Safari эсвэл Chrome-д буулгаж нээнэ үү")); }
    catch { window.prompt(t("Энэ линкийг хуулаад хөтөч дээрээ нээнэ үү"), l); }
  };
  const open = () => {
    const l = new URL(link());
    location.href = os === "android"
      ? `intent://${l.host}${l.pathname}${l.search}#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=${encodeURIComponent(l.toString())};end`
      : `x-safari-${l.toString()}`;
  };

  return (
    <div className="inapp" role="note">
      <b>{t("Банкны апп нээгдэхгүй байж магадгүй")}</b>
      <p>{t(os === "ios"
        ? "Та Facebook/Instagram доторх хөтөч ашиглаж байна. Төлбөрөө банкны аппаар хийхийн тулд Safari-д нээнэ үү (баруун дээд ••• → «Open in external browser»)."
        : "Та Facebook/Instagram доторх хөтөч ашиглаж байна. Төлбөрөө банкны аппаар хийхийн тулд Chrome эсвэл өөр хөтөч дээр нээнэ үү.")}</p>
      <div className="inapp__btns">
        {os !== "other" && <button type="button" className="inapp__btn inapp__btn--main" onClick={open}>{t(os === "ios" ? "Safari-д нээх" : "Chrome-д нээх")}</button>}
        <button type="button" className="inapp__btn" onClick={copy}>{t("Линк хуулах")}</button>
      </div>
      <small>{t("Сагс тань хамт шилжинэ.")}</small>
    </div>
  );
}
