import type { Metadata } from "next";
import { isLang, t as tr } from "@/lib/i18n";
import { BranchList } from "@/components/branch-list";

export async function generateMetadata({ params }: PageProps<"/[lang]/locations">): Promise<Metadata> {
  const { lang } = await params;
  return { title: isLang(lang) ? tr(lang, "Coffee Namu — Байршил") : "Coffee Namu" };
}

export default async function LocationsPage({ params }: PageProps<"/[lang]/locations">) {
  const { lang } = await params;
  return (
    <main className="page page--wide locations">
      <BranchList lang={lang} />
    </main>
  );
}
