// The cake menu: branch picker, then the cakes two per row (like the shop's list).
// Used by /cakes and by the home page under the hero.
import type { Cake } from "@/lib/catalog";
import { BranchPicker } from "./pickup";
import { CakeCard } from "./cake-bits";

export function CakeList({ cakes }: { cakes: Cake[] }) {
  const rows = Array.from({ length: Math.ceil(cakes.length / 2) }, (_, r) => cakes.slice(r * 2, r * 2 + 2));
  return (
    <>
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
    </>
  );
}
