// Two languages: Mongolian (the source text) and English.
// Pages write Mongolian; t(lang, "…") gives the English line when lang is "en".
import { EN } from "./i18n-en";

export const locales = ["mn", "en"] as const;
export type Lang = (typeof locales)[number];
export const isLang = (v: unknown): v is Lang => v === "mn" || v === "en";

// Words inside longer texts (names, addresses, sizes, counts)
const PARTS: [RegExp, string][] = [
  [/Хуримын ордны зүүн хаалга/g, "Wedding Palace, east gate"],
  [/Хуримын ордон/g, "Wedding Palace"],
  [/Урьдчилсан захиалга\. Хүргэлтийн үйлчилгээ байхгүй\./g, "Pre-order only. No delivery."],
  [/12-р сарын (\d+)/g, "December $1"],
  [/Салбар (\d+):/g, "Branch $1:"],
  [/Салбар-(\d+)/g, "Branch $1"],
  [/СБД/g, "Sükhbaatar dist."],
  [/ХУД/g, "Khan-Uul dist."],
  [/(\d+)-р хороо/g, "khoroo $1"],
  [/(\d+)-р давхар/g, "floor $1"],
  [/(\d+) давхарт/g, "floor $1"],
  [/([\d/]+)-р байр/g, "building $1"],
  [/хотхон/g, "complex"],
  [/(\d+) ?см/g, "$1 cm"],
  [/([\d–]+) зүсэм/g, "$1 slices"],
  [/(\d+)ш сагсанд нэмэгдлээ/g, "$1 added to cart"],
  [/(\d+)ш/g, "$1 pcs"],
  [/Бүтээгдэхүүн \((\d+)\)/g, "Items ($1)"],
  [/^(.+) салбар$/, "$1 branch"],
  [/^(.+) сагслах$/, "Add $1 to cart"],
  [/^Энэ цагт (\d+) бялуу л үлдсэн\. Тоог багасгах эсвэл өөр цаг сонгоно уу$/, "Only $1 cakes left for this time. Order fewer or pick another time"],
  [/^Энэ салбарт (\d+) бялуу л үлдсэн\. Тоог багасгах эсвэл өөр салбар сонгоно уу$/, "Only $1 cakes left at this branch. Order fewer or pick another branch"],
  [/^Энэ салбарт (\d+) бялуу үлдсэн$/, "Only $1 cakes left at this branch"],
  [/^(.+) (\d+) ширхэг л үлдсэн$/, "Only $2 of $1 left"],
  [/^(.+) дууссан$/, "$1 is sold out"],
  [/^(\d+) ширхэг үлдсэн$/, "Only $1 left"],
  [/^(\d+) үлдсэн$/, "$1 left"],
  [/^Зураг (\d+)$/, "Photo $1"],
  [/^(.+) устгах$/, "Remove $1"],
];

const CYR = /[А-Яа-яЁёӨөҮү]/;

/** English for a Mongolian text; the text itself when there is none or lang is "mn". */
export function t(lang: Lang, mn: string): string {
  if (lang === "mn" || !mn || !CYR.test(mn)) return mn;
  const core = mn.replace(/\s+/g, " ").trim();
  const hit = EN[core];
  if (hit !== undefined) return hit;
  let out = core;
  for (const [re, rep] of PARTS) out = out.replace(re, rep);
  return out;
}

/** A link inside the site for this language: href(lang, "/cakes") -> "/en/cakes" */
export const href = (lang: Lang, path = "/") => `/${lang}${path === "/" ? "" : path}`;
