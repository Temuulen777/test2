"use client";
// What the visitor picked, kept in the browser (same keys as the first site, so nothing is lost).
// Every hook re-renders when the value changes — in this tab or in another one.
import { useCallback, useMemo, useSyncExternalStore } from "react";
import { useCakes } from "@/components/catalog";
import { branches, isBranch, isPickupDate, pickupDates, resolveKey, slotOn, slotsOf } from "./catalog";
import type { Cake, PickupDate, TimeSlot } from "./catalog";

const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

function subscribe(cb: () => void) {
  listeners.add(cb);
  window.addEventListener("storage", cb);
  return () => {
    listeners.delete(cb);
    window.removeEventListener("storage", cb);
  };
}

function read(key: string): string | null {
  try { return localStorage.getItem(key); } catch { return null; }
}
export function write(key: string, value: string) {
  try { localStorage.setItem(key, value); } catch { /* private mode: keep going */ }
  emit();
}

/** Raw text stored under key (null on the server and before it is set). */
export function useStored(key: string) {
  return useSyncExternalStore(subscribe, () => read(key), () => null);
}

function parse<T>(raw: string | null, fallback: T): T {
  if (!raw) return fallback;
  try { return JSON.parse(raw) as T; } catch { return fallback; }
}

// ---- Cart: { "3": 2, "3-15": 1 } ----
export type Cart = Record<string, number>;
export function cleanCart(cakes: Cake[], c: unknown): Cart {
  const out: Cart = {};
  if (c && typeof c === "object") {
    for (const [k, n] of Object.entries(c as Record<string, unknown>)) {
      const q = Math.floor(Number(n));
      if (resolveKey(cakes, k) && q > 0) out[k] = Math.min(q, 99);
    }
  }
  return out;
}
export function useCart() {
  const cakes = useCakes();
  const raw = useStored("namu-cart");
  const cart = useMemo(() => cleanCart(cakes, parse(raw, {})), [cakes, raw]);
  const setCart = useCallback((next: Cart) => write("namu-cart", JSON.stringify(cleanCart(cakes, next))), [cakes]);
  const add = useCallback((key: string, n = 1) => {
    const now = cleanCart(cakes, parse(read("namu-cart"), {}));
    now[key] = (now[key] || 0) + n;
    write("namu-cart", JSON.stringify(cleanCart(cakes, now)));
  }, [cakes]);
  const count = Object.values(cart).reduce((a, b) => a + b, 0);
  return { cart, setCart, add, count };
}

// ---- Branch ----
export function useBranch() {
  const raw = useStored("namu-branch");
  const id = isBranch(raw) ? raw : "1";
  const setBranch = useCallback((v: string) => { if (isBranch(v)) write("namu-branch", v); }, []);
  return { id, branch: branches[id], setBranch };
}

// ---- Pick-up day and time ----
export function usePickup() {
  const raw = useStored("namu-pickup");
  const p = parse<{ date?: unknown; time?: unknown }>(raw, {});
  const date: PickupDate = isPickupDate(p.date) ? p.date : pickupDates[0].value;
  const time: TimeSlot = slotOn(date, p.time) ? p.time : slotsOf(date)[0]; // a time the chosen day has
  const setPickup = useCallback(
    (next: { date?: PickupDate; time?: TimeSlot }) => {
      const cur = parse<{ date?: unknown; time?: unknown }>(read("namu-pickup"), {});
      const date = next.date ?? (isPickupDate(cur.date) ? cur.date : pickupDates[0].value);
      const want = next.time ?? cur.time;
      // Dec 31 has no 17:00-19:00: moving to it keeps the time only if that day offers it
      write("namu-pickup", JSON.stringify({ date, time: slotOn(date, want) ? want : slotsOf(date)[0] }));
    }, []);
  return { date, time, setPickup };
}

// ---- Customer: name + phone ----
export type Customer = { name: string; phone: string; phone2?: string; email?: string };
export function useCustomer() {
  const raw = useStored("namu-customer");
  const c = parse<Customer | null>(raw, null);
  const customer = c && typeof c.name === "string" && /^\d{8}$/.test(c.phone) ? c : null;
  const setCustomer = useCallback((v: Customer) => write("namu-customer", JSON.stringify(v)), []);
  return { customer, setCustomer };
}

// ---- Look: New Year theme (on unless turned off), dark mode (off unless turned on) ----
export function useFlag(key: "namu-festive" | "namu-dark") {
  const raw = useStored(key);
  const on = key === "namu-festive" ? raw !== "off" : raw === "on";
  const set = useCallback((v: boolean) => write(key, v ? "on" : "off"), [key]);
  return [on, set] as const;
}
