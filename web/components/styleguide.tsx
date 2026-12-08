"use client";
// Coffee Namu design system, laid out in twelve numbered sections. Colors are read from the
// live CSS, and the samples use the site's real classes and components, so the page always
// matches the shop.
import { useEffect, useMemo, useState } from "react";
import { useFlag } from "@/lib/store";
import { useCakes } from "./catalog";
import { useLang } from "./lang";
import { useToast } from "./toast";
import { CakeCard, Chips, HotBadge, SizePrice } from "./cake-bits";
import {
  ArrowIcon, BackIcon, BagIcon, CartIcon, FlameIcon, GearIcon, MapIcon, PersonIcon, ShareIcon, TrashIcon,
} from "./icons";

// ---------------------------------------------------------------- data

const TOC = [
  ["principles", "Зарчим"], ["brand", "Брэнд"], ["color", "Өнгө"], ["type", "Үсэг"],
  ["spacing", "Зай"], ["shape", "Хэлбэр"], ["stroke", "Шугам"], ["shade", "Сүүдэр, шил"],
  ["icons", "Дүрс"], ["components", "Компонент"], ["sections", "Хэсгүүд"], ["motion", "Хөдөлгөөн"],
] as const;

type Mode = "plain" | "festive" | "dark" | "dark-festive";
const MODES: [Mode, string][] = [["plain", "Энгийн"], ["festive", "Шинэ жил"], ["dark", "Dark"], ["dark-festive", "Dark + Шинэ жил"]];

const CORE = [
  ["--gray-000", "Цаас: карт, цонх, бараан товчны бичиг"],
  ["--gray-100", "Шугам: хүрээ, хуваагч"],
  ["--gray-400", "Туслах бичиг, идэвхгүй зүйл"],
  ["--gray-900", "Бэх: үндсэн бичиг, дүрс, тоолуур"],
] as const;

const ACCENT: [string, string, string][] = [
  ["Бэх товч", "#18181b", "ЗАХИАЛАХ. Энгийн горимын гол үйлдэл (брэнд: үндсэн хар)."],
  ["namu blue", "#385e83", "Брэнд бук · туслах өнгө. Шинэ жилийн горимын гол товч, цэсний идэвхтэй дүрс, hover, тоолуурын цэг."],
  ["namu beige", "#e4c6a3", "Брэнд бук · туслах өнгө. Дулаан онцлол, 20% тунгалагаар дэвсгэр хэсэгт."],
  ["namu green", "#8da597", "Брэнд бук · туслах өнгө. «Сагсанд нэмэгдлээ» мэдэгдэл, хадгалсан цэг."],
  ["Accent", "#d8747a", "Брэнд бук · онцлох өнгө. «Эрэлттэй» (Best seller) тэмдэг, «нээлттэй» цэг. Бичиг нь хар."],
  ["Алдаа", "#b5232f", "«Энэ цаг дүүрсэн» гэх мэт сануулга. Dark: #ff7b85."],
  ["Анхааруулга", "#b26a00", "«N ширхэг үлдсэн» тэмдэглэл."],
  ["Мэдэгдэл", "#f3b23a", "Facebook/Instagram хөтчийн анхааруулга. 12% дэвсгэр, 40% хүрээ."],
  ["Дууссан", "#8a8a8a", "«Дууссан» тэмдэг. Зураг 70% саарал, 75% тод."],
  ["Chip хүрээ", "#e3e3e3", "Сонгогдоогүй chip-ийн хүрээ."],
  ["Зөөлөн гадаргуу", "#f8f9fb", "Захиалагчийн мөр. Хүрээ #e6e8eb."],
];

const SEASON: [string, string, string][] = [
  ["Өвлийн дээд", "#d9e2ec", "Шинэ жилийн дэвсгэрийн градиент 0%"],
  ["Өвлийн дунд", "#e3e9f0", "45%. Цагаан цас тод харагдахаар бүдэг хөх саарал"],
  ["Өвлийн доод", "#d2dce7", "100%"],
  ["Шөнийн дэвсгэр", "#111317", "Dark горимын дэвсгэр"],
  ["Шөнийн гадаргуу", "#17191d", "Dark: --gray-000"],
  ["Шөнийн шугам", "#2c3037", "Dark: --gray-100"],
];

const SEMANTIC: [string, string, string, string, string][] = [
  ["Дэвсгэр", "#ffffff", "#d9e2ec → #d2dce7", "#111317", "#11161d → #0f141a"],
  ["Гадаргуу", "#ffffff", "#ffffff", "#17191d", "#17191d"],
  ["Шугам", "#efefef", "#efefef", "#2c3037", "#2c3037"],
  ["Туслах бичиг", "#727272", "#727272", "#9ba4af", "#9ba4af"],
  ["Үндсэн бичиг", "#222222", "#222222", "#eceff3", "#eceff3"],
  ["Гол товч", "#18181b", "#385e83", "#eceff3", "#385e83"],
  ["Цэсний hover", "#ffffff", "#385e83", "rgba(255,255,255,.18)", "#385e83"],
];

const SCALE: [number, string][] = [
  [11, "Сагсны тоо, жижиг тэмдэг"], [12, "«Эрэлттэй» тэмдэг, тайлбар"], [13, "Цэс (утсанд), горимын товч"],
  [14, "Цэс, chip, товч, сануулга"], [15, "Бялууны нэр, САГСЛАХ"], [16, "Үндсэн бичвэр"], [17, "Үнэ (бүтээгдэхүүн)"],
  [18, "Дэд гарчиг, нийт дүн"], [20, "Цонхны гарчиг"], [22, "Бүтээгдэхүүний нэр"], [24, "Хуудасны гарчиг"],
  [26, "Хэсгийн том гарчиг"], [32, "Нүүрний гарчиг (утсанд), дараа нь clamp()"],
];

const SPACE: [number, number][] = [[2, 12], [4, 14], [6, 11], [8, 18], [10, 6], [12, 15], [14, 5], [16, 4], [18, 3], [24, 7], [32, 5], [40, 3]];

const LAYOUT: [string, string][] = [
  ["393px", "Утасны үндсэн өргөн (.page): Figma-гийн iPhone фрэйм"],
  ["560px", "Дээд цэсний дээд өргөн, хажуудаа 12px"],
  ["12px", "Цэс дээрээсээ sticky, горимын товч баруун дээд буланд"],
  ["16px", "Сагсны товч баруун доод буланд (fixed)"],
  ["96px", "Toast мессеж доороос"],
  ["820px", "Desktop эхлэх цэг: галерейн сум, 4 багана"],
];

const RADII: [string, string][] = [
  ["4px", "Салбарын карт"], ["6px", "Chip, тоо ширхэг"], ["8px", "Жижиг товч, сануулга"],
  ["10px", "Том товч, САГСЛАХ, тэмдгийн булан"], ["16px", "Захиалагчийн мөр"], ["26px", "Нүүрний бялууны карт"],
  ["9999px", "Цэс, toast, горимын товч, тоолуур"], ["50%", "Сагсны товч, цэг"],
];

const STROKES: [string, string, React.CSSProperties][] = [
  ["Hairline · 1px var(--gray-100)", "Карт, бүтээгдэхүүний товч, хуваагч", { border: "1px solid var(--gray-100)" }],
  ["Chip · 1px #e3e3e3", "Сонгогдоогүй сонголт", { border: "1px solid #e3e3e3" }],
  ["Сонгогдсон · 1px + inset 1px", "2px мэт харагдана, layout хөдлөхгүй", { border: "1px solid var(--gray-900)", boxShadow: "inset 0 0 0 1px var(--gray-900)" }],
  ["Шил · 1px white 75%", "Цэс, бүтээгдэхүүний доод мөр", { border: "1px solid rgba(255,255,255,.75)", background: "linear-gradient(135deg,#dfe6ee,#c9d4e0)" }],
  ["Focus · 2px solid, offset 2px", ":focus-visible, гарын Tab", { outline: "2px solid var(--gray-900)", outlineOffset: 2 }],
  ["Тоо ширхэг · 1px var(--gray-900)", "Бараан хүрээтэй − 1 + бүлэг", { border: "1px solid var(--gray-900)" }],
];

const SHADOWS: [string, string, string][] = [
  ["Шилэн хөвөлт", "Дээд цэс, бүтээгдэхүүний мөр. blur(20px) saturate(180%) хамт",
    "0 10px 30px rgba(30,45,70,.14), 0 1px 2px rgba(30,45,70,.08), inset 0 1px 0 rgba(255,255,255,.95)"],
  ["Цэсний hover", "Хулгана очиход бөмбөлөг 1px өргөгдөнө", "0 4px 14px rgba(30,45,70,.16), inset 0 1px 0 #fff"],
  ["Toast", "Доод мессеж", "0 4px 16px rgba(0,0,0,.15)"],
  ["Сагсны товч", "Баруун доод дугуй товч", "0 4px 12px rgba(0,0,0,.15)"],
  ["Горимын товч", "«🎄 Шинэ жил» шилжүүлэгч", "0 2px 8px rgba(0,0,0,.08)"],
  ["Хөх туяа", "Нүүрний гол товчны hover", "0 16px 36px rgba(56,94,131,.45)"],
];

const SVG_ICONS = ["pin", "calendar", "clock", "slice", "chevron", "chevron-down", "close", "close-small", "plus", "minus", "minus-active", "basket"];

const SECTIONS: [string, string, string, string][] = [
  ["Hero", "components/hero.tsx", "Тоолуур, гарчгийн маск, эргэдэг бялууны тавцан (чирэх, сум, гар, trackpad), «Салбараа сонгох».", "/"],
  ["Бялууны жагсаалт", "app/[lang]/cakes/page.tsx · cake-bits.tsx", "2/4 баганат карт: зураг, «Эрэлттэй», hover-т гарах САГСЛАХ, хэмжээ·зүсэм·үнэ.", "/cakes"],
  ["Салбар сонгогч", "components/pickup.tsx", "Дээд талын салбар цэс; ?pick=1-ээр шууд нээгдэж, сонгосны дараа жагсаалт руу гүйлгэнэ.", "/cakes?pick=1"],
  ["Бүтээгдэхүүн", "components/product.tsx", "Scroll-snap галерей (цэг, жижиг зураг, сум), хэмжээ chip, тоо ширхэг, ижил бялуунууд.", "/cakes/red-velvet"],
  ["Сагс", "components/checkout.tsx", "Захиалгын мөрүүд, нийт дүн, захиалагч, хязгаарын сануулга, in-app хөтчийн анхааруулга.", "/cart"],
  ["Сагсны цонх", "components/cart-sheet.tsx", "Доороос гарах сагс, дугуй сагсны товчноос нээгдэнэ.", "/cakes"],
  ["Байршил", "app/[lang]/locations/page.tsx", "8 салбарын карт: зураг, хаяг, газрын зураг.", "/locations"],
  ["Захиалгын төлөв", "components/order-status.tsx", "Төлбөрийн дараах «Баярлалаа» хуудас, төлөв шалгана.", "/order"],
  ["Цэс, горим, цас", "components/chrome.tsx", "Шилэн цэс, захиалагчийн цонх, тохиргоо (dark, хэл), Шинэ жилийн цас.", "/cakes"],
  ["Footer", "components/footer.tsx", "Холбоо барих, сошиал, он.", "/cakes"],
];

type Trig = "Ачаалах" | "Scroll" | "Hover" | "Дарах" | "Swipe" | "Орчин";
type Purp = "Reveal" | "Шилжилт" | "Hover" | "Дарах хариу" | "Төлөв" | "Орчин";
type Motion = { name: string; slug: string; kind: "Macro" | "Micro"; trig: Trig[]; purp: Purp; desc: string; where: string; cfg: string; reduced: string; note?: string };

const MOTIONS: Motion[] = [
  { name: "Scroll Reveal", slug: "scroll-reveal", kind: "Macro", trig: ["Scroll"], purp: "Reveal", desc: "Хэсгүүд доороос бага зэрэг томорч гарч ирнэ.", where: "globals.css · .reveal-on .rv → .in", cfg: "translateY(48px) scale(.97) → 0 · opacity 0.9s · transform 1.1s · ease-out-expo", reduced: "Шууд харагдана" },
  { name: "Hero Text Rise", slug: "hero-rise", kind: "Macro", trig: ["Ачаалах"], purp: "Reveal", desc: "Нүүрний бичвэрүүд ээлжлэн дээш гарна.", where: ".hero__text > *", cfg: "1s · ease-out-expo · мөр бүр саатуулга", reduced: "Хөдөлгөөнгүй" },
  { name: "Headline Mask", slug: "hero-line", kind: "Macro", trig: ["Ачаалах"], purp: "Reveal", desc: "Гарчгийн мөр бүр далд хүрээнээс гулсаж гарна.", where: ".hero__line > span", cfg: "1.1s · ease-out-expo", reduced: "Хөдөлгөөнгүй" },
  { name: "Stage In", slug: "hero-stage-in", kind: "Macro", trig: ["Ачаалах"], purp: "Шилжилт", desc: "Бялууны тавцан бичвэрийн дараа орж ирнэ.", where: ".hero__stage", cfg: "1.4s · delay 0.3s · ease-out-expo", reduced: "Хөдөлгөөнгүй" },
  { name: "Cake Deck Turn", slug: "deck-turn", kind: "Macro", trig: ["Дарах", "Swipe"], purp: "Шилжилт", desc: "Бялуунуудыг чирж, сумаар, гараар (← →) эсвэл trackpad-аар эргүүлнэ.", where: "hero.tsx · .hero__deck", cfg: "transform 0.6s ease-out-expo · 70px чирэлт = 1 бялуу · trackpad 450ms", reduced: "Чирэлт ажиллана, эргэлт шууд", note: "Босоо чирэлт хуудсыг гүйлгэнэ (touch-action: pan-y)." },
  { name: "Gallery Snap", slug: "gallery-snap", kind: "Macro", trig: ["Swipe", "Дарах"], purp: "Шилжилт", desc: "Бүтээгдэхүүний зургууд snap-аар гүйнэ, цэг ба жижиг зураг дагана.", where: "product.tsx · .product__track", cfg: "scroll-snap-type: x mandatory · smooth scroll", reduced: "Гүйлгэх нь шууд" },
  { name: "Snowfall", slug: "snowfall", kind: "Macro", trig: ["Орчин"], purp: "Орчин", desc: "Шинэ жилийн горимд canvas дээр цас орно.", where: "chrome.tsx · .snow-canvas", cfg: "requestAnimationFrame · z-index 15 · pointer-events: none", reduced: "Горимоо унтраавал зогсоно" },
  { name: "Glow Drift", slug: "hero-drift", kind: "Macro", trig: ["Орчин"], purp: "Орчин", desc: "Нүүрний дулаан гэрэл аажим хөвнө.", where: ".hero__glow", cfg: "18s · ease-in-out · infinite alternate", reduced: "Зогсоно" },
  { name: "Scroll Cue", slug: "hero-scroll", kind: "Macro", trig: ["Орчин"], purp: "Орчин", desc: "«Доош гүйлгэ» заагч.", where: ".hero__scroll span", cfg: "1.8s · ease-in-out · infinite", reduced: "Зогсоно" },
  { name: "Cart Bump", slug: "bump", kind: "Micro", trig: ["Дарах"], purp: "Дарах хариу", desc: "Сагсанд нэмэхэд сагсны товч нэг цохилно.", where: ".cart-button.bump · .product__cart.bump", cfg: "scale 1 → 1.18 → 1 · 0.35s ease", reduced: "Хэвээр (маш богино)" },
  { name: "Nav Lift", slug: "nav-lift", kind: "Micro", trig: ["Hover"], purp: "Hover", desc: "Цэсний дүрс тод бөмбөлөг болж 1px өргөгдөнө; Шинэ жилд namu blue.", where: ".glass-nav__links a · .glass-nav__icon", cfg: "translateY(-1px) · background, box-shadow 0.2s", reduced: "Өргөгдөхгүй, өнгө солигдоно", note: "Зөвхөн (hover: hover) төхөөрөмжид." },
  { name: "Hero Button Glow", slug: "hero-btn", kind: "Micro", trig: ["Hover"], purp: "Hover", desc: "Гол товч namu blue туяатай болж, сум 3px доош.", where: ".hero__btn--primary", cfg: "transform, box-shadow 0.25s ease-out-expo · svg 0.3s", reduced: "Хэвээр" },
  { name: "Branch Card Hover", slug: "branch-card", kind: "Micro", trig: ["Hover"], purp: "Hover", desc: "Салбарын картын хүрээ, сүүдэр тодорно.", where: ".branch-card", cfg: "border-color 0.2s · box-shadow, transform 0.3s", reduced: "Хэвээр" },
  { name: "Live Dot", slug: "hero-pulse", kind: "Micro", trig: ["Орчин"], purp: "Орчин", desc: "«Захиалга нээлттэй» цэг долгионтой.", where: ".hero__eyebrow-dot::after", cfg: "1.8s · ease-out · infinite", reduced: "Зогсоно" },
  { name: "Accent Shine", slug: "hero-shine", kind: "Micro", trig: ["Орчин"], purp: "Орчин", desc: "Онцлох үгэн дээгүүр гялбаа гүйнэ.", where: ".hero__accent", cfg: "5s · linear · infinite", reduced: "Зогсоно" },
  { name: "Card Float", slug: "hero-float", kind: "Micro", trig: ["Орчин"], purp: "Орчин", desc: "Нүүрний жижиг карт хөвнө.", where: ".hero__card-float", cfg: "6s · ease-in-out · infinite", reduced: "Зогсоно" },
  { name: "Stamp Spin", slug: "hero-spin", kind: "Micro", trig: ["Орчин"], purp: "Орчин", desc: "Дугуй тамга аажим эргэнэ.", where: ".hero__stamp svg", cfg: "16s · linear · infinite", reduced: "Зогсоно" },
  { name: "Tag Pop", slug: "hero-tag", kind: "Micro", trig: ["Дарах", "Swipe"], purp: "Төлөв", desc: "Бялуу солигдоход нэрийн шошго дахин гарна.", where: ".hero__tag.is-in", cfg: "0.7s · ease-out-expo", reduced: "Зогсоно" },
  { name: "Toast", slug: "toast", kind: "Micro", trig: ["Дарах"], purp: "Төлөв", desc: "«Сагсанд нэмэгдлээ» мессеж доор 2.2 секунд.", where: "toast.tsx · .toast", cfg: "2200ms · aria-live=polite", reduced: "Хэвээр" },
  { name: "Chip Select", slug: "chip-select", kind: "Micro", trig: ["Дарах"], purp: "Дарах хариу", desc: "Сонгосон chip бараан хүрээтэй болно.", where: ".chip[aria-checked=true]", cfg: "inset 0 0 0 1px · font-weight 500 · шууд", reduced: "Хэвээр" },
];
const TRIGS: Trig[] = ["Ачаалах", "Scroll", "Hover", "Дарах", "Swipe", "Орчин"];
const PURPS: Purp[] = ["Reveal", "Шилжилт", "Hover", "Дарах хариу", "Төлөв", "Орчин"];

const EASINGS: [string, string, string][] = [
  ["ease-out-expo", "cubic-bezier(0.16, 1, 0.3, 1)", "Гол муруй (10 газар): reveal, hero, тавцан, товч"],
  ["ease", "ease", "Жижиг хариу: bump"],
  ["ease-in-out", "ease-in-out", "Орчны давталт: гэрэл, хөвөлт, заагч"],
  ["linear", "linear", "Тасралтгүй эргэлт ба гялбаа"],
];
const DURATIONS: [string, string][] = [
  ["0.15s", "Өнгө солих (chip, товч)"], ["0.2s", "Hover: цэс, цэг"], ["0.3s", "Карт, сагсны товчны байрлал"],
  ["0.35s", "Cart Bump"], ["0.6s", "Тавцан эргэх"], ["0.9–1.1s", "Reveal, hero бичвэр"], ["1.4s", "Hero тавцан орж ирэх"], ["5–18s", "Орчны давталт"],
];

// ---------------------------------------------------------------- helpers

const toHex = (v: string) => {
  const m = v.match(/rgba?\(([^)]+)\)/);
  if (!m) return v.trim();
  const [r, g, b] = m[1].split(",").map((x) => parseInt(x));
  return "#" + [r, g, b].map((x) => x.toString(16).padStart(2, "0")).join("");
};

function useCssVars(names: readonly string[], mode: Mode) {
  const [vals, setVals] = useState<Record<string, string>>({});
  useEffect(() => {
    const id = requestAnimationFrame(() => {
      const cs = getComputedStyle(document.documentElement);
      setVals(Object.fromEntries(names.map((n) => [n, cs.getPropertyValue(n).trim()])));
    });
    return () => cancelAnimationFrame(id);
  }, [names, mode]);
  return vals;
}

function Section({ id, n, title, lead, children }: { id: string; n: number; title: string; lead?: string; children: React.ReactNode }) {
  return (
    <section className="sg-sec" id={id} aria-labelledby={id + "-h"}>
      <h2 className="sg-sec__h" id={id + "-h"}><span>{String(n).padStart(2, "0")}</span>{title}</h2>
      {lead && <p className="sg-lead">{lead}</p>}
      {children}
    </section>
  );
}
const Code = ({ children }: { children: React.ReactNode }) => <code className="sg-code">{children}</code>;

// ---------------------------------------------------------------- page

export function Styleguide() {
  const { href } = useLang();
  const toast = useToast();
  const cakes = useCakes();
  const [festive, setFestive] = useFlag("namu-festive");
  const [dark, setDark] = useFlag("namu-dark");
  const mode: Mode = dark ? (festive ? "dark-festive" : "dark") : festive ? "festive" : "plain";
  const setMode = (m: Mode) => {
    const f = m === "festive" || m === "dark-festive", d = m === "dark" || m === "dark-festive";
    setFestive(f); setDark(d);
    document.documentElement.classList.toggle("festive", f);
    document.documentElement.classList.toggle("dark", d);
  };
  const coreNames = useMemo(() => CORE.map((c) => c[0]), []);
  const core = useCssVars(coreNames, mode);

  const [size, setSize] = useState<number>(21);
  const [slot, setSlot] = useState("10:00");
  const [qty, setQty] = useState(2);
  const [bump, setBump] = useState(0);
  const [shown, setShown] = useState(true);
  const [trig, setTrig] = useState<Trig[]>([]);
  const [purp, setPurp] = useState<Purp[]>([]);
  const toggle = <T,>(list: T[], v: T) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);
  const motions = MOTIONS.filter((m) => (!trig.length || m.trig.some((t) => trig.includes(t))) && (!purp.length || purp.includes(m.purp)));
  const cake = cakes[0];

  return (
    <div className="sg">
      <header className="sg-top">
        <div>
          <p className="sg-eyebrow">Coffee Namu · /styleguide</p>
          <h1 className="sg-h1">Coffee Namu дизайн систем</h1>
          <p className="sg-lead">Шинэ жилийн бялууны сайтын өнгө, үсэг, хэлбэр, компонент, хөдөлгөөн. Өнгөнүүдийг сайтын бодит CSS-ээс шууд уншиж, жишээнүүдийг сайтын жинхэнэ компонентоор зурсан. Доорх товчоор 4 горимын аль нэгээр харна уу.</p>
        </div>
        <div className="sg-modes" role="radiogroup" aria-label="Горим">
          {MODES.map(([m, l]) => (
            <button key={m} type="button" role="radio" aria-checked={mode === m} className="sg-mode" onClick={() => setMode(m)}>{l}</button>
          ))}
        </div>
      </header>

      <div className="sg-body">
        <nav className="sg-toc" aria-label="Агуулга">
          <ol>{TOC.map(([id, l], i) => <li key={id}><a href={"#" + id}><span>{String(i + 1).padStart(2, "0")}</span>{l}</a></li>)}</ol>
        </nav>

        <main className="sg-main">
          {/* 01 */}
          <Section id="principles" n={1} title="Зарчим">
            <div className="sg-grid sg-grid--4">
              {[
                ["Брэндийн өнгө", "Брэнд бук: хар, цагаан үндсэн; namu blue, beige, green туслах; #D8747A зөвхөн онцлоход (Best seller)."],
                ["Шил ба гэрэл", "Цэс, доод мөр нь бүдгэрүүлсэн шил: тунгалаг цагаан градиент, тод дээд ирмэг, зөөлөн хөвөх сүүдэр."],
                ["Утсанд эхэлнэ", "393px-ийн Figma фрэймээс эхэлж, 820px-ээс өргөсгөнө. Товч ≥ 40px, нэг гараар захиална."],
                ["Тайван хөдөлгөөн", "Нэг муруй: ease-out-expo. Хурдан эхэлж зөөлөн зогсоно. prefers-reduced-motion-д бүгд зогсоно."],
              ].map(([h, p]) => <div className="sg-card" key={h}><h3>{h}</h3><p>{p}</p></div>)}
            </div>
          </Section>

          {/* 02 */}
          <Section id="brand" n={2} title="Брэнд" lead="Лого: public/assets/namu-logo.png (хар). Бараан дэвсгэр дээр filter: invert(1).">
            <div className="sg-grid sg-grid--3">
              {[["Цагаан дээр", "sg-logo--paper", ""], ["Өвлийн дэвсгэр дээр", "sg-logo--winter", ""], ["Бараан дээр", "sg-logo--night", "invert(1)"]].map(([l, c, f]) => (
                <figure className={"sg-logo " + c} key={l}>
                  <img src="/assets/namu-logo.png" alt="coffee namu" width={112} height={65} style={{ filter: f || undefined }} />
                  <figcaption>{l}</figcaption>
                </figure>
              ))}
            </div>
            <table className="sg-table">
              <tbody>
                <tr><th>Цэсний лого</th><td>67 × 39px · <Code>.site-logo</Code></td></tr>
                <tr><th>Жагсаалтын лого</th><td>69 × 40px · <Code>.logo</Code></td></tr>
                <tr><th>Нэр</th><td>«Coffee Namu». Логон дээр жижиг үсгээр «coffee namu».</td></tr>
              </tbody>
            </table>
          </Section>

          {/* 03 */}
          <Section id="color" n={3} title="Өнгө">
            <h3 className="sg-h3">Үндсэн токен · globals.css <Code>:root</Code></h3>
            <p className="sg-note">Утгыг одоогийн горимоос шууд уншиж байна. Dark горимд 4 токен бүгд солигдоно.</p>
            <div className="sg-swatches">
              {CORE.map(([n, use]) => (
                <div className="sg-sw" key={n}>
                  <span className="sg-sw__chip" style={{ background: `var(${n})` }} />
                  <b>{n}</b><span className="sg-mono">{core[n] ? toHex(core[n]) : "…"}</span><small>{use}</small>
                </div>
              ))}
            </div>
            <h3 className="sg-h3">Онцлох ба төлөвийн өнгө</h3>
            <div className="sg-swatches">
              {ACCENT.map(([n, hex, use]) => (
                <div className="sg-sw" key={n}>
                  <span className="sg-sw__chip" style={{ background: hex }} />
                  <b>{n}</b><span className="sg-mono">{hex}</span><small>{use}</small>
                </div>
              ))}
            </div>
            <h3 className="sg-h3">Улирал ба шөнө</h3>
            <div className="sg-swatches">
              {SEASON.map(([n, hex, use]) => (
                <div className="sg-sw" key={n}>
                  <span className="sg-sw__chip" style={{ background: hex }} />
                  <b>{n}</b><span className="sg-mono">{hex}</span><small>{use}</small>
                </div>
              ))}
            </div>
            <h3 className="sg-h3">Семантик өнгө горим бүрээр</h3>
            <div className="sg-scroll">
              <table className="sg-table sg-table--sem">
                <thead><tr><th>Үүрэг</th>{MODES.map(([m, l]) => <th key={m} className={mode === m ? "is-on" : ""}>{l}</th>)}</tr></thead>
                <tbody>
                  {SEMANTIC.map(([role, ...v]) => (
                    <tr key={role}><th>{role}</th>{v.map((x, i) => (
                      <td key={i} className={MODES[i][0] === mode ? "is-on" : ""}>
                        <span className="sg-dot" style={{ background: x.includes("→") ? `linear-gradient(180deg, ${x.split(" → ")[0]}, ${x.split(" → ")[1]})` : x }} />
                        <span className="sg-mono">{x}</span>
                      </td>))}</tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Section>

          {/* 04 */}
          <Section id="type" n={4} title="Үсэг">
            <h3 className="sg-h3">Үсгийн гэр бүл</h3>
            <div className="sg-family">
              <div className="sg-family__spec">Аа Өө Үү 0123 ₮</div>
              <div><b>Inter</b> · next/font/google · latin + cyrillic · 400–800 · <Code>--font-inter</Code><br /><small>Бүх гарчиг, бичвэр, товч, үнэ. Нөөц: system-ui, sans-serif. Нэг л гэр бүл.</small></div>
            </div>
            <div className="sg-weights">
              {[400, 500, 600, 700, 800].map((w) => <div key={w} style={{ fontWeight: w }}><span>{w}</span>Шинэ жилийн бялуу</div>)}
            </div>
            <h3 className="sg-h3">Хэмжээний шатлал · px</h3>
            <div className="sg-scale">
              {SCALE.map(([px, use]) => (
                <div className="sg-scale__row" key={px}>
                  <span className="sg-mono">{px}px</span>
                  <span style={{ fontSize: px, fontWeight: px >= 18 ? 700 : 500 }}>Өглөөний кофе, баярын бялуу</span>
                  <small>{use}</small>
                </div>
              ))}
            </div>
            <h3 className="sg-h3">Бичвэрийн хэв маяг</h3>
            <div className="sg-styles">
              <div><h1 className="checkout__title" style={{ margin: 0 }}>Сагс</h1><Code>.checkout__title · 24 / 700</Code></div>
              <div><span className="cake__name">Red Velvet Cake</span><Code>.cake__name · 15 / 700</Code></div>
              <div><span style={{ fontSize: 18, fontWeight: 700 }}>139,800₮</span><Code>Үнэ · 18 / 700 · таслалтай мянгат + ₮</Code></div>
              <div><span style={{ fontSize: 14, fontWeight: 700, letterSpacing: "0.02em" }}>ХУДАЛДАН АВАЛТ ҮРГЭЛЖЛҮҮЛЭХ</span><Code>Товчны бичиг · 14 / 700 · tracking 0.02em · том үсэг</Code></div>
              <div><span style={{ fontSize: 14, color: "var(--gray-400)" }}>Салбараас очиж авна</span><Code>Туслах · 14 / 400 · --gray-400</Code></div>
            </div>
          </Section>

          {/* 05 */}
          <Section id="spacing" n={5} title="Зай" lead="Ихэвчлэн 4-ийн хэмнэлтэй: 4, 8, 12, 16, 24, 32. Доорх нь CSS-ийн gap утгууд, хэдэн удаа хэрэглэгдсэнээр.">
            <div className="sg-space">
              {SPACE.map(([px, n]) => (
                <div className="sg-space__row" key={px}>
                  <span className="sg-mono">{px}px</span><span className="sg-space__bar" style={{ width: px * 4 }} /><small>{n}×</small>
                </div>
              ))}
            </div>
            <h3 className="sg-h3">Байршил</h3>
            <table className="sg-table"><tbody>{LAYOUT.map(([v, d]) => <tr key={d}><th className="sg-mono">{v}</th><td>{d}</td></tr>)}</tbody></table>
          </Section>

          {/* 06 */}
          <Section id="shape" n={6} title="Хэлбэр">
            <div className="sg-grid sg-grid--4">
              {RADII.map(([r, use]) => (
                <div className="sg-radius" key={r}><span style={{ borderRadius: r }} /><b className="sg-mono">{r}</b><small>{use}</small></div>
              ))}
            </div>
          </Section>

          {/* 07 */}
          <Section id="stroke" n={7} title="Шугам">
            <div className="sg-grid sg-grid--3">
              {STROKES.map(([n, use, st]) => (
                <div className="sg-stroke" key={n}><span style={st} /><b>{n}</b><small>{use}</small></div>
              ))}
            </div>
          </Section>

          {/* 08 */}
          <Section id="shade" n={8} title="Сүүдэр, шил">
            <div className="sg-grid sg-grid--3">
              {SHADOWS.map(([n, use, sh]) => (
                <div className="sg-shadow" key={n}><span style={{ boxShadow: sh }} /><b>{n}</b><small>{use}</small><code className="sg-code sg-code--block">{sh}</code></div>
              ))}
            </div>
            <h3 className="sg-h3">Шилэн гадаргуу</h3>
            <div className="sg-glass-demo">
              <div className="sg-glass-demo__bg" aria-hidden="true" />
              <nav className="glass-nav sg-glass-nav" aria-label="Жишээ цэс">
                <div className="glass-nav__links">
                  <a href="#shade" aria-current="page">Нүүр</a><a href="#shade">Бялуу</a><a href="#shade">Байршил</a>
                </div>
                <div className="glass-nav__end">
                  <a className="glass-nav__icon" href="#shade" aria-label="Сагс"><BagIcon /><span className="glass-nav__badge">2</span></a>
                  <button className="glass-nav__icon" type="button" aria-label="Захиалагч"><PersonIcon /></button>
                </div>
              </nav>
            </div>
            <p className="sg-note"><Code>.glass-nav</Code> · градиент white 72% → 38% → 55% · <Code>backdrop-filter: blur(20px) saturate(180%)</Code> · 1px white 75% хүрээ. Хулганаа холбоос дээр аваачаад hover-ийг үзээрэй.</p>
          </Section>

          {/* 09 */}
          <Section id="icons" n={9} title="Дүрс" lead="Шугаман дүрс: inline SVG, stroke 1.6–2px, currentColor (components/icons.tsx). Figma-гаас гаргасан жижиг дүрс: public/assets/*.svg (dark-д invert).">
            <div className="sg-icons">
              {([["BagIcon", <BagIcon key="a" />], ["PersonIcon", <PersonIcon key="b" />], ["CartIcon", <CartIcon key="c" />], ["GearIcon", <GearIcon key="d" />],
                ["BackIcon", <BackIcon key="e" />], ["ArrowIcon", <ArrowIcon key="f" />], ["ShareIcon", <ShareIcon key="g" />], ["MapIcon", <MapIcon key="h" />],
                ["TrashIcon", <TrashIcon key="i" />], ["FlameIcon", <FlameIcon key="j" />]] as [string, React.ReactNode][]).map(([n, el]) => (
                <div className="sg-icon" key={n}>{el}<small>{n}</small></div>
              ))}
              {SVG_ICONS.map((n) => (
                <div className="sg-icon" key={n}><img src={`/assets/${n}.svg`} alt="" width={18} height={18} /><small>{n}.svg</small></div>
              ))}
            </div>
            <p className="sg-note">Хэрэглээ: <Code>{"<BagIcon size={20} />"}</Code> · Төлбөрийн лого: <Code>pocket.png</Code>, <Code>storepay.jpg</Code></p>
          </Section>

          {/* 10 */}
          <Section id="components" n={10} title="Компонент">
            <h3 className="sg-h3">Товч · <Code>.summary__order</Code> <Code>.summary__continue</Code></h3>
            <p className="sg-note">50px өндөр, 10px булан, 14 / 700, tracking 0.02em. Гол товч энгийн горимд бэх, Шинэ жилд улаан, dark-д цайвар. Идэвхгүй: 35% тод.</p>
            <div className="sg-row">
              <button className="summary__order" type="button" style={{ margin: 0 }}>ЗАХИАЛАХ</button>
              <button className="summary__order" type="button" disabled style={{ margin: 0 }}>ЗАХИАЛАХ</button>
              <a className="summary__continue" href="#components">ХУДАЛДАН АВАЛТ ҮРГЭЛЖЛҮҮЛЭХ</a>
            </div>
            <div className="customer-form__actions sg-row--narrow">
              <button type="button" className="customer-form__cancel">Болих</button>
              <button type="button" className="customer-form__save">Хадгалах</button>
            </div>

            <h3 className="sg-h3">Chip · <Code>Chips</Code> <Code>.chip</Code></h3>
            <p className="sg-note">Хэмжээ, өдөр, цаг, салбар сонгох. role=radio. Идэвхгүй chip доороо шалтгаантай.</p>
            <Chips label="Хэмжээ" value={size} onPick={setSize} options={[{ value: 15, label: "15 см" }, { value: 21, label: "21 см" }]} />
            <div style={{ height: 10 }} />
            <Chips label="Цаг" value={slot} onPick={setSlot} options={[
              { value: "09:00", label: "09:00", disabled: true, note: "дүүрсэн" }, { value: "10:00", label: "10:00" },
              { value: "11:00", label: "11:00", note: "3 үлдсэн" }, { value: "12:00", label: "12:00", disabled: true, note: "хаагдсан" },
            ]} />

            <h3 className="sg-h3">Тэмдэг · <Code>.hot-badge</Code> <Code>.sold-badge</Code></h3>
            <div className="sg-row">
              <div className="sg-badge-box"><HotBadge /></div>
              <div className="sg-badge-box"><span className="hot-badge sold-badge">Дууссан</span></div>
              <span className="glass-nav__badge" style={{ position: "static" }}>3</span>
            </div>

            <h3 className="sg-h3">Тоо ширхэг · <Code>.qty</Code></h3>
            <div className="sg-row">
              <div className="order-item__qty qty" role="group" aria-label="Тоо ширхэг">
                <button className="qty__btn" type="button" aria-label="Хасах" disabled={qty <= 1} onClick={() => setQty(qty - 1)}>−</button>
                <span className="qty__value">{qty}</span>
                <button className="qty__btn" type="button" aria-label="Нэмэх" onClick={() => setQty(Math.min(99, qty + 1))}>+</button>
              </div>
            </div>

            <h3 className="sg-h3">Сануулга · <Code>.summary__warn</Code> <Code>.inapp</Code></h3>
            <div className="sg-grid sg-grid--2">
              <ul className="summary__warn" style={{ margin: 0 }}><li>Энэ цаг дүүрсэн. Өөр цаг эсвэл салбар сонгоно уу</li></ul>
              <div className="inapp" style={{ margin: 0 }}><b>Банкны апп нээгдэхгүй байж магадгүй</b><p>Facebook/Instagram доторх хөтөч. Safari эсвэл Chrome-д нээнэ үү.</p></div>
            </div>

            <h3 className="sg-h3">Toast · <Code>useToast()</Code></h3>
            <button className="sg-btn" type="button" onClick={() => toast("Red Velvet Cake 21 см · 1ш сагсанд нэмэгдлээ")}>Toast харуулах</button>

            <h3 className="sg-h3">Үнэ · <Code>SizePrice</Code></h3>
            {cake && <div className="sg-card"><SizePrice cake={cake} /></div>}

            <h3 className="sg-h3">Бялууны карт · <Code>CakeCard</Code></h3>
            <p className="sg-note">Жинхэнэ компонент, жинхэнэ өгөгдөл.</p>
            <div className="sg-cards">{cakes.slice(0, 2).map((c) => <CakeCard key={c.id} cake={c} />)}</div>
          </Section>

          {/* 11 */}
          <Section id="sections" n={11} title="Хэсгүүд" lead="Сайтын хуудас, хэсэг бүр, аль файлд байгаа, хаана харагдах.">
            <div className="sg-list">
              {SECTIONS.map(([n, f, d, p]) => (
                <div className="sg-list__item" key={n}>
                  <div><b>{n}</b><Code>{f}</Code><p>{d}</p></div>
                  <a href={href(p.split("?")[0]) + (p.includes("?") ? "?" + p.split("?")[1] : "")} target="_blank" rel="noreferrer">Хуудсан дээр харах ↗</a>
                </div>
              ))}
            </div>
          </Section>

          {/* 12 */}
          <Section id="motion" n={12} title="Хөдөлгөөн">
            <div className="sg-filters">
              <div><span>Үүсгэгч</span>{TRIGS.map((t) => <button key={t} type="button" className="sg-tag" aria-pressed={trig.includes(t)} onClick={() => setTrig(toggle(trig, t))}>{t}</button>)}</div>
              <div><span>Зориулалт</span>{PURPS.map((p) => <button key={p} type="button" className="sg-tag" aria-pressed={purp.includes(p)} onClick={() => setPurp(toggle(purp, p))}>{p}</button>)}</div>
              <div className="sg-filters__count"><b>{motions.length} / {MOTIONS.length}</b> хөдөлгөөн
                {(trig.length > 0 || purp.length > 0) && <button type="button" className="sg-link" onClick={() => { setTrig([]); setPurp([]); }}>Цэвэрлэх</button>}
              </div>
              <small>Нэг мөрөнд хэд сонговол аль нэг нь, мөр хооронд хоёул таарах ёстой.</small>
            </div>
            {motions.length === 0 && <p className="sg-note">Сонгосон шүүлтүүрт тохирох хөдөлгөөн алга.</p>}
            {(["Macro", "Micro"] as const).map((k) => motions.some((m) => m.kind === k) && (
              <div key={k}>
                <h3 className="sg-h3">{k === "Macro" ? "Macro · хуудас, хэсгийн түвшин" : "Micro · элементийн түвшин"}</h3>
                <div className="sg-grid sg-grid--2">
                  {motions.filter((m) => m.kind === k).map((m) => (
                    <article className="sg-motion" key={m.slug}>
                      <header><b>{m.name}</b><Code>{m.slug}</Code><span className="sg-pill">{m.purp}</span></header>
                      <p>{m.desc}</p>
                      <dl>
                        <dt>Үүсгэгч</dt><dd>{m.trig.join(", ")}</dd>
                        <dt>Хаана</dt><dd className="sg-mono">{m.where}</dd>
                        <dt>Тохиргоо</dt><dd>{m.cfg}</dd>
                        <dt>Reduced</dt><dd>{m.reduced}</dd>
                      </dl>
                      {m.note && <p className="sg-warn">Анхаар: {m.note}</p>}
                    </article>
                  ))}
                </div>
              </div>
            ))}

            <h3 className="sg-h3">Easing</h3>
            <table className="sg-table"><tbody>{EASINGS.map(([n, v, u]) => <tr key={n}><th>{n}</th><td className="sg-mono">{v}</td><td>{u}</td></tr>)}</tbody></table>
            <h3 className="sg-h3">Duration</h3>
            <table className="sg-table"><tbody>{DURATIONS.map(([v, u]) => <tr key={v}><th className="sg-mono">{v}</th><td>{u}</td></tr>)}</tbody></table>

            <h3 className="sg-h3">Тоглуулж үзэх</h3>
            <div className="sg-grid sg-grid--4">
              <div className="sg-play">
                <button key={bump} type="button" className={"sg-play__bump" + (bump ? " bump" : "")} onClick={() => setBump((b) => b + 1)} aria-label="Cart Bump тоглуулах"><CartIcon /></button>
                <b>Cart Bump</b><small>scale 1.18 · 0.35s</small>
              </div>
              <div className="sg-play">
                <div className="sg-play__stage"><div className={"sg-play__reveal" + (shown ? " is-in" : "")} /></div>
                <button type="button" className="sg-link" onClick={() => setShown((s) => !s)}>{shown ? "Нуух" : "Reveal"}</button>
                <b>Scroll Reveal</b><small>48px · scale .97 · 1.1s</small>
              </div>
              <div className="sg-play">
                <span className="sg-play__lift">Hover</span>
                <b>Nav Lift</b><small>-1px · 0.2s</small>
              </div>
              <div className="sg-play">
                <span className="sg-play__float" />
                <b>Card Float</b><small>6s · ease-in-out</small>
              </div>
            </div>
          </Section>
        </main>
      </div>
    </div>
  );
}
