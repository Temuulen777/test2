import type { Metadata } from "next";
import { getCakes } from "@/lib/server/cakes";
import { isLang, t } from "@/lib/i18n";
import { BranchPicker } from "@/components/pickup";
import { CakeCard } from "@/components/cake-bits";

export async function generateMetadata({ params }: PageProps<"/[lang]/cakes">): Promise<Metadata> {
  const { lang } = await params;
  return { title: isLang(lang) ? t(lang, "Coffee Namu — Бялуу") : "Coffee Namu" };
}

export default async function CakesPage() {
  const cakes = await getCakes();
  // Two per row, like the shop's list
  const rows = Array.from({ length: Math.ceil(cakes.length / 2) }, (_, r) => cakes.slice(r * 2, r * 2 + 2));
  return (
    <main className="home">
      <header className="home__header">
        <img className="logo" src="/assets/namu-logo.png" alt="coffee namu" width={69} height={40} />
        <BranchPicker />
      </header>
      <div className="cake-rows">
        {rows.map((row, r) => (
          <div className="cake-row" key={r}>
            {row.map((c) => <CakeCard key={c.slug} cake={c} />)}
          </div>
        ))}
      </div>
    </main>
  );
}
