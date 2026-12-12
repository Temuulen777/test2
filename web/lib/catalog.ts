// Shop data: sizes, prices, branches, pick-up days.
// The cakes themselves live in Supabase (public.cakes) and are edited at /admin. The server loads them
// (lib/server/cakes.ts), and pages get them through <CatalogProvider> (components/catalog.tsx).

export type Size = 15 | 21;

export type Cake = {
  id: number;           // never changes: cart keys use it
  slug: string;
  name: string;
  sizes: Size[];        // sizes this cake comes in
  price15: number | null; // ₮, 15 см
  price21: number | null; // ₮, 21 см
  photo: string;        // file in /public/assets, or a full URL (uploaded at /admin)
  gallery: string[];    // more photos for the cake page, same kinds of values
  code?: string;        // product code from the shop
  feature?: string;     // "Онцлог, шинж чанар" in Mongolian
  featureEn?: string;   // the same in English
  nutrition?: Nutrition; // "Тэжээллэг чанар" from the shop page
};

/** Per the shop page: moisture, fat and sugar in %, energy in kcal */
export type Nutrition = { water: number; fat: number; sugar: number; kcal: number };

export const cakeBySlug = (cakes: Cake[], slug: string) => cakes.find((c) => c.slug === slug);
export const hasSize = (cake: Cake, size: number): size is Size => cake.sizes.includes(size as Size);
export const defaultSize = (cake: Cake): Size => (Math.max(...cake.sizes) as Size);
export const priceOf = (cake: Cake, size: Size) => (size === 15 ? cake.price15 : cake.price21) ?? 0;
export const slicesOf = (size: Size) => (size === 15 ? "4–5" : "8–10");
export const srcOf = (p: string) => (/^https:\/\//.test(p) ? p : "/assets/" + p);
export const photoUrl = (cake: Cake) => srcOf(cake.photo);

// Colour of the cloth behind each cake in its main photo (sampled from the photos, 2026-12-10).
// Dark mode paints the chosen size / day / time in it. bg = fill, ink = text on it.
const TINTS = {
  blue: { bg: "#a8cfe6", ink: "#0e2433" },
  red: { bg: "#e0322a", ink: "#ffffff" },
  green: { bg: "#93ab7a", ink: "#14210d" },
} as const;
const TINT_OF: Record<string, keyof typeof TINTS> = {
  "choco-blue-velvet": "blue", "gangnam-passion": "blue", "red-velvet": "blue",
  matilda: "red", oreo: "red", "oreo-cheese": "red",
  "real-tiramisu": "green", "rich-cheese": "green", strawberry: "green",
};
/** CSS variables for a cake's tint; new cakes keep the site red */
export const tintOf = (slug: string) => {
  const t = TINTS[TINT_OF[slug]];
  return t ? ({ "--tint": t.bg, "--tint-ink": t.ink } as React.CSSProperties) : undefined;
};
/** Our own WebP photos come with a 600px copy ("cake-1.webp" → "cake-1-sm.webp"): lets lists load the small one */
export const srcSetOf = (p: string) =>
  /^cake-\d+(-\d+)?\.webp$/.test(p) ? `${srcOf(p.replace(/\.webp$/, "-sm.webp"))} 600w, ${srcOf(p)} 1200w` : undefined;
/** The main photo first, then the extra ones */
export const photosOf = (cake: Cake) => [cake.photo, ...cake.gallery];
export const money = (n: number) => n.toLocaleString("en-US");
export const tugrik = (n: number) => money(n) + "₮";

// ---- Branches ----
/** id: our key (orders, limits); no: the number the shop uses ("Салбар 7") */
export type Branch = { id: string; no: number; name: string; floor: string; desc: string; address: string; map?: string;
  /** Pin on the map (Google Maps "Coffee Namu - … branch") */ lat: number; lng: number; placeId?: string };

export const branches: Record<string, Branch> = {
  1: { id: "1", no: 1, name: "IC Tower", floor: "", desc: "СБД, 1-р хороо, IC Tower, 2 давхарт", address: "СБД, 1-р хороо, IC Tower, 2 давхарт", lat: 47.9118695, lng: 106.9297981, placeId: "ChIJwTVJ8-aTll0RT_rERCSsBfs" },
  2: { id: "2", no: 2, name: "Central Tower", floor: "", desc: "СБД, 8-р хороо, Central Tower, 2 давхарт", address: "СБД, 8-р хороо, Central Tower, 2 давхарт", lat: 47.9180871, lng: 106.9196847, placeId: "ChIJm0XzQJOTll0Ro_2gWPeO45Q" },
  3: { id: "3", no: 3, name: "Gerlug Vista", floor: "", desc: "ХУД, 18-р хороо, Gerlug Vista хотхон, 58/7-р байр", address: "ХУД, 18-р хороо, Gerlug Vista хотхон, 58/7-р байр", lat: 47.8984951, lng: 106.927439, placeId: "ChIJKxlTFrSTll0RMzkqgaCZlVM" },
  4: { id: "4", no: 4, name: "Altan Joloo Tower", floor: "", desc: "СБД, 3-р хороо, Altan Joloo Tower, 1 давхарт", address: "СБД, 3-р хороо, Altan Joloo Tower, 1 давхарт", lat: 47.9125698, lng: 106.9063046, placeId: "ChIJCSrh3x6Tll0RCo09K-Wb2-M" },
  5: { id: "5", no: 5, name: "Tara Center", floor: "", desc: "ХУД, 15-р хороо, Vega city хотхон, Tara center, 2 давхарт", address: "ХУД, 15-р хороо, Vega city хотхон, Tara center, 2 давхарт", lat: 47.900045, lng: 106.9214921, placeId: "ChIJO2my4-mTll0RkuVJp7mXhjQ" },
  6: { id: "6", no: 7, name: "Хуримын ордон", floor: "", desc: "СБД, 1-р хороо, Хуримын ордны зүүн хаалга", address: "СБД, 1-р хороо, Хуримын ордны зүүн хаалга", map: "https://maps.app.goo.gl/U7fZfX9SxWM3pXbH8", lat: 47.914281, lng: 106.9201676 },
  7: { id: "7", no: 9, name: "Sila Centre", floor: "", desc: "ХУД, 19-р хороо, Sila Centre, 2 давхарт", address: "ХУД, 19-р хороо, Sila Centre, 2 давхарт", lat: 47.8941174, lng: 106.9078885, placeId: "ChIJfROtJF2Tll0RaiR4LEqVy8E" },
  8: { id: "8", no: 10, name: "Silk Road", floor: "", desc: "ХУД, 18-р хороо, Silk Road Residence, Silk Bazaar, 1-р давхар", address: "ХУД, 18-р хороо, Silk Road Residence, Silk Bazaar, 1-р давхар", lat: 47.896553, lng: 106.918311 },
};

// Display order (same as the shop's product page)
export const branchOrder = ["1", "2", "3", "4", "6", "7", "8", "5"];
export const isBranch = (id: unknown): id is string => typeof id === "string" && id in branches;

// Google Maps: exact share link when the shop gave one, otherwise a search by name
export const branchMapUrl = (b: Branch) =>
  b.map || (b.placeId
    ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent("Coffee Namu " + b.name)}&query_place_id=${b.placeId}`
    : `https://www.google.com/maps/search/?api=1&query=${b.lat},${b.lng}`);

// ---- Pick-up: only Dec 30 and 31; each day has its own two-hour time slots ----
export const pickupDates = [
  { value: "12/30", label: "12-р сарын 30" },
  { value: "12/31", label: "12-р сарын 31" },
] as const;
export const slotsByDate = {
  "12/30": ["09:00-11:00", "11:00-13:00", "13:00-15:00", "15:00-17:00", "17:00-19:00"],
  "12/31": ["09:00-11:00", "11:00-13:00", "13:00-15:00", "15:00-17:00"],
} as const;
/** Every slot of any day, in time order */
export const timeSlots = [...new Set(Object.values(slotsByDate).flat())] as const;
export type PickupDate = (typeof pickupDates)[number]["value"];
export type TimeSlot = (typeof slotsByDate)[PickupDate][number];
export const isPickupDate = (v: unknown): v is PickupDate => pickupDates.some((d) => d.value === v);
export const isTimeSlot = (v: unknown): v is TimeSlot => (timeSlots as readonly string[]).includes(v as string);
/** The slots of one day */
export const slotsOf = (d: PickupDate): readonly TimeSlot[] => slotsByDate[d];
/** That slot is offered on that day */
export const slotOn = (d: PickupDate, t: unknown): t is TimeSlot => (slotsByDate[d] as readonly string[]).includes(t as string);

// ---- Cart keys (kept from the first site): "3" = cake 3 in 21 см, "3-15" = cake 3 in 15 см ----
export const cartKey = (id: number, size: Size) => (size === 15 ? `${id}-15` : String(id));
export const keyInfo = (k: string) => {
  const [i, s] = k.split("-");
  return { index: Number(i), size: (s === "15" ? 15 : 21) as Size };
};
/** The cake and size behind a cart key, or null if the key is stale (cake gone or hidden / size not sold). */
export const resolveKey = (cakes: Cake[], k: string) => {
  const { index, size } = keyInfo(k);
  const cake = cakes.find((c) => c.id === index);
  return cake && hasSize(cake, size) && priceOf(cake, size) > 0 ? { cake, size } : null;
};
