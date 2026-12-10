"use client";
// Small pieces shared by the cake list, product page and cart.
import Link from "next/link";
import { photoUrl, priceOf, slicesOf, srcSetOf, tugrik, type Cake, type Size } from "@/lib/catalog";
import { useLang } from "./lang";
import { useAvailability } from "./availability";
import { FlameIcon } from "./icons";

export const Slices = ({ n }: { n: string }) => (
  <span className="cake__slices"><img src="/assets/slice.svg" alt="" width={13} height={11.375} />{n}</span>
);

/** "15 см · 5 | 89,800₮   21 см · 10 | 139,800₮" — only the sizes this cake comes in */
export function SizePrice({ cake }: { cake: Cake }) {
  const { t } = useLang();
  return (
    <span className="size-price">
      {cake.sizes.map((s) => (
        <span className="size-price__col" key={s}>
          <span className="size-price__size">{t(`${s}см`)}<span>·</span><Slices n={slicesOf(s)} /></span>
          <b>{tugrik(priceOf(cake, s))}</b>
        </span>
      ))}
    </span>
  );
}

export function HotBadge() {
  const { t } = useLang();
  return <span className="hot-badge"><FlameIcon />{t("Эрэлттэй")}</span>;
}

/** The cakes that wear "Эрэлттэй" */
const POPULAR = new Set(["real-tiramisu", "choco-blue-velvet", "gangnam-passion"]);

/** "Дууссан" when no piece is left, "Эрэлттэй" on the popular ones, otherwise nothing */
export function CakeBadge({ cake }: { cake: Cake }) {
  const { t } = useLang();
  const { soldOut } = useAvailability();
  if (soldOut(cake.id)) return <span className="hot-badge sold-badge">{t("Дууссан")}</span>;
  return POPULAR.has(cake.slug) ? <HotBadge /> : null;
}

export function CakeCard({ cake }: { cake: Cake }) {
  const { href } = useLang();
  const { soldOut } = useAvailability();
  return (
    <div className={"cake" + (soldOut(cake.id) ? " is-sold" : "")}>
      <Link className="cake__select" href={href("/cakes/" + cake.slug)}>
        <span className="cake__image">
          <img className="cake__photo" src={photoUrl(cake)} srcSet={srcSetOf(cake.photo)} sizes="(min-width: 820px) 300px, 50vw" alt={cake.name} width={225} height={344} loading="lazy" />
          <CakeBadge cake={cake} />
        </span>
        <span className="cake__text">
          <span className="cake__name">{cake.name}</span>
          <SizePrice cake={cake} />
        </span>
      </Link>
    </div>
  );
}

/** Row of round option buttons (size, day, time, branch) */
export function Chips<V extends string | number>({ label, options, value, onPick }: {
  label: string; options: { value: V; label: string; sub?: string; disabled?: boolean; note?: string }[]; value: V; onPick: (v: V) => void;
}) {
  return (
    <div className="chips" role="radiogroup" aria-label={label}>
      {options.map((o) => (
        <button key={o.value} className="chip" type="button" role="radio" aria-checked={o.value === value}
          disabled={o.disabled} title={o.note} onClick={() => onPick(o.value)}>
          {o.label}{o.sub && <small className="chip__sub">{o.sub}</small>}{o.note && <small className="chip__note">{o.note}</small>}
        </button>
      ))}
    </div>
  );
}

export const sizeLabel = (s: Size) => `${s} см`;
