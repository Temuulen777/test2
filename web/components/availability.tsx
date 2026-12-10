"use client";
// What can still be ordered (open/closed, places left per branch / day / time, cakes left).
// Read from /api/availability when the page opens, when the tab comes back, and every minute.
// The server checks all of it again when the order is placed; this only keeps people from picking
// what is already gone.
import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { slotTakes, type Availability } from "@/lib/availability";

type Ctx = { a: Availability | null; refresh: () => void };
const AvailabilityContext = createContext<Ctx>({ a: null, refresh: () => {} });

export function AvailabilityProvider({ children }: { children: React.ReactNode }) {
  const [a, setA] = useState<Availability | null>(null);
  const [version, setVersion] = useState(0);
  const refresh = useCallback(() => setVersion((v) => v + 1), []);

  useEffect(() => {
    let live = true;
    fetch("/api/availability", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d: Availability | null) => { if (live && d) setA(d); })
      .catch(() => {}); // keep the last answer; checkout still checks on the server
    return () => { live = false; };
  }, [version]);

  useEffect(() => {
    const id = setInterval(refresh, 60_000);
    const back = () => { if (document.visibilityState === "visible") refresh(); };
    document.addEventListener("visibilitychange", back);
    return () => { clearInterval(id); document.removeEventListener("visibilitychange", back); };
  }, [refresh]);

  return <AvailabilityContext.Provider value={{ a, refresh }}>{children}</AvailabilityContext.Provider>;
}

export function useAvailability() {
  const { a, refresh } = useContext(AvailabilityContext);
  return {
    ready: !!a,
    refresh,
    open: a?.open ?? true,
    /** Pocket Zero is connected */
    pocket: !!a?.pocket,
    /** Admin lets the New Year look show (true until the first answer arrives) */
    festive: a?.festive ?? true,
    festiveKnown: !!a,
    /** Pieces of this cake still for sale; null = no limit */
    cakeLeft: (id: number) => a?.cakesLeft[String(id)] ?? null,
    soldOut: (id: number) => a?.cakesLeft[String(id)] === 0,
    slot: (branch: string, date: string, time: string) => a?.slots[branch]?.[date]?.[time],
    /** Cakes this branch can still hand out over both days; null = no limit or not known yet */
    branchLeft: (branch: string) => a?.branches?.[branch]?.left ?? null,
    /** The slot can take n more cakes (true until the first answer arrives) */
    takes: (branch: string, date: string, time: string, n = 1) => {
      if (!a) return true;
      if (!a.open) return false;
      const s = a.slots[branch]?.[date]?.[time];
      return s ? slotTakes(s, n) : true;
    },
  };
}
