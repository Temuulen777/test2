// What can still be ordered: open/closed, places left per branch / day / time, cakes left.
// Built on the server from public.availability() and sent to the browser by /api/availability.
import { branchOrder, pickupDates, slotsOf } from "./catalog";

export type Settings = {
  orders_open: boolean;
  close_at: string | null;
  slot_lead_minutes: number;
  slot_capacity: number | null;                   // default total cakes per branch for the season
  pending_hold_minutes: number;
  pickup_year: number;
  festive: boolean;                               // New Year look on the site (admin switch)
  updated_at?: string;
};
export type Raw = {
  settings: Settings;
  branch_capacity: Record<string, number>;
  slots: { b: string; d: string; t: string; q: number }[];
  cakes: Record<string, number>;
  now: string;
};

/** cap / left are the branch's season total (both days); used is this time slot's own count (admin grid) */
export type Slot = { cap: number | null; used: number; left: number | null; closed: boolean };
export type BranchLeft = { cap: number | null; used: number; left: number | null };
export type Availability = {
  open: boolean;                                  // orders accepted at all
  closeAt: string | null;
  slots: Record<string, Record<string, Record<string, Slot>>>; // branch → date → time
  cakesLeft: Record<string, number | null>;      // cake id → pieces left (null = no limit)
  branches: Record<string, BranchLeft>;           // branch → cakes it can still hand out (both days)
  pocket?: boolean;                               // Pocket Zero is connected and can be picked
  festive?: boolean;                              // admin lets the New Year look show
};

/** Start of a slot ("12/30", "09:00-12:00") in Ulaanbaatar time (UTC+8, no daylight saving). */
export function slotStart(year: number, date: string, time: string) {
  const [m, d] = date.split("/").map(Number);
  const [h, min] = time.split("-")[0].split(":").map(Number);
  return Date.UTC(year, m - 1, d, h - 8, min);
}

export function build(raw: Raw, stock: Record<string, number | null>): Availability {
  const s = raw.settings;
  const now = new Date(raw.now).getTime();
  const open = s.orders_open && !(s.close_at && now >= new Date(s.close_at).getTime());
  const used = new Map(raw.slots.map((x) => [`${x.b}|${x.d}|${x.t}`, Number(x.q)]));

  const slots: Availability["slots"] = {};
  const branches: Availability["branches"] = {};
  for (const b of branchOrder) {
    const cap = raw.branch_capacity[b] ?? s.slot_capacity;
    const total = raw.slots.filter((x) => x.b === b).reduce((n, x) => n + Number(x.q), 0);
    const left = cap == null ? null : Math.max(cap - total, 0);
    branches[b] = { cap, used: total, left };
    slots[b] = {};
    for (const { value: d } of pickupDates) {
      slots[b][d] = {};
      for (const t of slotsOf(d)) {
        const u = used.get(`${b}|${d}|${t}`) ?? 0;
        const closed = !open || now >= slotStart(s.pickup_year, d, t) - s.slot_lead_minutes * 60_000;
        slots[b][d][t] = { cap, used: u, left, closed };
      }
    }
  }

  const cakesLeft: Availability["cakesLeft"] = {};
  for (const [id, st] of Object.entries(stock)) cakesLeft[id] = st == null ? null : Math.max(st - Number(raw.cakes[id] ?? 0), 0);
  return { open, closeAt: s.close_at, slots, cakesLeft, branches, festive: s.festive !== false };
}

/** A slot can take n more cakes */
export const slotTakes = (s: Slot | undefined, n = 1) => !!s && !s.closed && (s.left == null || s.left >= n);
