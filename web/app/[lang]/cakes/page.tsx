import type { Metadata } from "next";
import { getCakes } from "@/lib/server/cakes";
import { isLang, t } from "@/lib/i18n";
import { CakeList } from "@/components/cake-list";

export async function generateMetadata({ params }: PageProps<"/[lang]/cakes">): Promise<Metadata> {
  const { lang } = await params;
  return { title: isLang(lang) ? t(lang, "Coffee Namu — Бялуу") : "Coffee Namu" };
}

export default async function CakesPage() {
  const cakes = await getCakes();
  return (
    <main className="home">
      <CakeList cakes={cakes} />
    </main>
  );
}
