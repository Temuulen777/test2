import "server-only";
// The cakes, read from Supabase (public.cakes). Admins change them at /admin.
import { connection } from "next/server";
import type { Cake, Nutrition, Size } from "@/lib/catalog";
import { db } from "./db";
import { env } from "./env";

export type CakeRow = {
  id: number; slug: string; name: string; sizes: number[]; price15: number | null; price21: number | null;
  photo: string; gallery: string[] | null; code: string | null; feature_mn: string | null; feature_en: string | null;
  nutrition?: Nutrition | null;
  sort: number; hidden: boolean; stock: number | null; updated_at: string; updated_by: string | null;
};

export const toCake = (r: CakeRow): Cake => ({
  id: r.id,
  slug: r.slug,
  name: r.name,
  sizes: [...r.sizes].sort((a, b) => a - b) as Size[],
  price15: r.price15,
  price21: r.price21,
  photo: r.photo,
  gallery: r.gallery ?? [],
  ...(r.code ? { code: r.code } : {}),
  ...(r.feature_mn ? { feature: r.feature_mn } : {}),
  ...(r.feature_en ? { featureEn: r.feature_en } : {}),
  ...(r.nutrition ? { nutrition: r.nutrition } : {}),
});

const dbReady = () => !!(env("SUPABASE_URL") && env("SUPABASE_SERVICE_ROLE_KEY"));

/** Cakes on sale, in menu order, straight from the database. Throws if it cannot read them. */
export async function loadCakes(): Promise<Cake[]> {
  const { data, error } = await db()
    .from("cakes")
    .select("*")
    .eq("hidden", false)
    .order("sort")
    .order("id");
  if (error) throw new Error("cakes: " + error.message);
  return (data as CakeRow[]).map(toCake);
}

// Each Worker instance keeps the list for a few seconds, so a busy page does not ask the database
// on every visit. An admin's change shows on the site within this time.
const TTL = 10_000;
let kept: { at: number; cakes: Cake[] } | null = null;

/** Cakes for pages. Rendered per request (not at build time), so admin changes show up. */
export async function getCakes(): Promise<Cake[]> {
  await connection();
  if (!dbReady()) return FALLBACK; // local work without keys
  if (kept && Date.now() - kept.at < TTL) return kept.cakes;
  try {
    const cakes = await loadCakes();
    kept = { at: Date.now(), cakes };
    return cakes;
  } catch (e) {
    console.error(e);
    return kept?.cakes ?? FALLBACK; // keep the site up; checkout reads the database itself and fails safely
  }
}

/** Lets the next page view read fresh data from this instance (after an admin saves). */
export const forgetCakes = () => { kept = null; };

// The launch menu, used only when Supabase is not set up (local work) or cannot be reached.
const FALLBACK: Cake[] = [
  { id: 0, slug: "red-velvet", name: "Red Velvet Cake", sizes: [15, 21], price15: 89800, price21: 139800, photo: "cake-1.webp", gallery: ["cake-1-2.webp", "cake-1-3.webp"], code: "2710030" },
  { id: 1, slug: "oreo-cheese", name: "Oreo Cheese Cake", sizes: [21], price15: 89800, price21: 139800, photo: "cake-2.webp", gallery: ["cake-2-2.webp", "cake-2-3.webp"], code: "2710034" },
  { id: 2, slug: "strawberry", name: "Strawberry Cake", sizes: [15, 21], price15: 84800, price21: 139800, photo: "cake-3.webp", gallery: ["cake-3-2.webp", "cake-3-3.webp"], code: "2710026" },
  { id: 3, slug: "rich-cheese", name: "Rich Cheese Cake", sizes: [21], price15: 89800, price21: 139800, photo: "cake-4.webp", gallery: ["cake-4-2.webp", "cake-4-3.webp"], code: "2710022" },
  { id: 4, slug: "matilda", name: "Matilda Cake", sizes: [15], price15: 69800, price21: 99800, photo: "cake-5.webp", gallery: ["cake-5-2.webp", "cake-5-3.webp"], code: "2710016" },
  { id: 5, slug: "oreo", name: "Oreo Cake", sizes: [15, 21], price15: 79800, price21: 129800, photo: "cake-6.webp", gallery: ["cake-6-2.webp", "cake-6-3.webp"], code: "2710018" },
  {
    id: 6, slug: "real-tiramisu", name: "Real Tiramisu Cake", sizes: [15, 21], price15: 79800, price21: 129800, photo: "cake-7.webp", gallery: ["cake-7-2.webp", "cake-7-3.webp"], code: "2710002",
    feature: "Какаоны нунтгаар бүрсэн, зөөлөн маскарпоне кремтэй сонгодог тирамису бялуу. Кофены анхилуун амттай баярын ширээний сонголт.",
    featureEn: "A classic tiramisu with soft mascarpone cream under a dusting of cocoa — a coffee-scented pick for the holiday table.",
  },
  { id: 7, slug: "gangnam-passion", name: "Gangnam Passion Cake", sizes: [21], price15: 89800, price21: 119800, photo: "cake-8.webp", gallery: ["cake-8-2.webp", "cake-8-3.webp"], code: "2710006" },
  { id: 8, slug: "choco-blue-velvet", name: "Choco Blue Velvet", sizes: [15, 21], price15: 89800, price21: 139800, photo: "cake-9.webp", gallery: ["cake-9-2.webp", "cake-9-3.webp"], code: "2710040" },
];
