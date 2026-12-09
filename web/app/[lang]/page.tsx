import { Hero } from "@/components/hero";
import { CakeList } from "@/components/cake-list";
import { BranchList } from "@/components/branch-list";
import { getCakes } from "@/lib/server/cakes";

// One long page: the hero, then the cakes, then the branches. The menu lights up the part in view.
export default async function HomePage({ params }: PageProps<"/[lang]">) {
  const { lang } = await params;
  const cakes = await getCakes();
  return (
    <>
      <Hero />
      <main className="home home-section" id="cakes">
        <CakeList cakes={cakes} />
      </main>
      <section className="page page--wide locations home-section" id="locations">
        <BranchList lang={lang} heading="h2" />
      </section>
    </>
  );
}
