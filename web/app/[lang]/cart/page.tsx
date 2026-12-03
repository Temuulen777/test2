import type { Metadata } from "next";
import { isLang, t } from "@/lib/i18n";
import { Checkout } from "@/components/checkout";

export async function generateMetadata({ params }: PageProps<"/[lang]/cart">): Promise<Metadata> {
  const { lang } = await params;
  return { title: isLang(lang) ? t(lang, "Coffee Namu — Сагс") : "Coffee Namu" };
}

export default function CartPage() {
  return <Checkout />;
}
