"use client";
// Cake page choices in one card: four tabs (size · day · time · branch) with the current choice under each,
// and below them only the open tab's options. Picking one slides the next tab in.
import { useRef, useState } from "react";
import { branchOrder, branches, pickupDates, priceOf, slicesOf, slotsOf, tintOf, tugrik, type Cake, type Size } from "@/lib/catalog";
import { useBranch, usePickup } from "@/lib/store";
import { useLang } from "./lang";
import { useAvailability } from "./availability";
import { sizeLabel } from "./cake-bits";

type Step = "size" | "date" | "time" | "branch";
const STEPS: Step[] = ["size", "date", "time", "branch"];
const LABELS: Record<Step, string> = { size: "Хэмжээ", date: "Өдөр", time: "Цаг", branch: "Салбар" };

export function OrderSteps({ cake, size, setSize }: { cake: Cake; size: Size; setSize: (s: Size) => void }) {
  const { t } = useLang();
  const { date, time, setPickup } = usePickup();
  const { id: branch, branch: b, setBranch } = useBranch();
  const { takes, branchLeft } = useAvailability();
  const [step, setStep] = useState<Step>("size");
  const [dir, setDir] = useState(1); // which way the options slide in
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const at = STEPS.indexOf(step);

  const valueOf: Record<Step, string> = {
    size: t(sizeLabel(size)),
    date, // "12/30": short enough for a tab
    time: time.replace(/:00/g, "").replace("-", "–"), // "09–11"
    branch: t(b.name),
  };

  const open = (s: Step) => {
    clearTimeout(timer.current);
    setDir(STEPS.indexOf(s) >= at ? 1 : -1);
    setStep(s);
  };
  // Pick, then move to the next tab after a short beat so the choice is seen
  const picked = (fn: () => void) => {
    fn();
    clearTimeout(timer.current);
    if (at < STEPS.length - 1) timer.current = setTimeout(() => { setDir(1); setStep(STEPS[at + 1]); }, 260);
  };

  return (
    <div className="steps-card" style={tintOf(cake.slug)}>
      <div className="steps-tabs" role="tablist" aria-label={t("Захиалгын сонголт")} style={{ "--at": at } as React.CSSProperties}>
        {STEPS.map((s) => (
          <button key={s} type="button" role="tab" id={`tab-${s}`} aria-selected={s === step} aria-controls="steps-pane"
            className="steps-tab" onClick={() => open(s)}>
            <span className="steps-tab__label">{t(LABELS[s])}</span>
            <span className="steps-tab__value">{valueOf[s]}</span>
          </button>
        ))}
        <span className="steps-tabs__line" aria-hidden="true" />
      </div>

      <div key={step} id="steps-pane" role="tabpanel" aria-labelledby={`tab-${step}`} className="steps-pane" data-dir={dir}>
        {step === "size" && (
          <div className="steps-opts steps-opts--2" role="radiogroup" aria-label={t("Хэмжээ")}>
            {cake.sizes.map((s) => (
              <button key={s} type="button" role="radio" aria-checked={s === size} className="steps-opt" onClick={() => picked(() => setSize(s))}>
                <b>{t(sizeLabel(s))}</b><span>{t(`${slicesOf(s)} зүсэм`)}</span><strong>{tugrik(priceOf(cake, s))}</strong>
              </button>
            ))}
          </div>
        )}

        {step === "date" && (
          <div className="steps-opts steps-opts--2" role="radiogroup" aria-label={t("Өдөр")}>
            {pickupDates.map((d) => {
              const slots = slotsOf(d.value);
              const ok = slots.some((s) => takes(branch, d.value, s));
              return (
                <button key={d.value} type="button" role="radio" aria-checked={d.value === date} className="steps-opt" disabled={!ok}
                  onClick={() => picked(() => setPickup({ date: d.value }))}>
                  <b>{t(d.label)}</b><span>{ok ? `${slots[0].slice(0, 5)}–${slots.at(-1)!.slice(-5)}` : t("хаагдсан")}</span>
                </button>
              );
            })}
          </div>
        )}

        {step === "time" && (
          <div className="steps-opts steps-opts--3" role="radiogroup" aria-label={t("Цаг")}>
            {slotsOf(date).map((s) => {
              const ok = takes(branch, date, s);
              return (
                <button key={s} type="button" role="radio" aria-checked={s === time} className="steps-opt" disabled={!ok}
                  onClick={() => picked(() => setPickup({ time: s }))}>
                  <b>{s}</b>{!ok && <span>{t("хаагдсан")}</span>}
                </button>
              );
            })}
          </div>
        )}

        {step === "branch" && (
          <div className="steps-opts steps-opts--list" role="radiogroup" aria-label={t("Салбар")}>
            {branchOrder.map((bid) => {
              const x = branches[bid];
              const n = branchLeft(bid);
              return (
                <button key={bid} type="button" role="radio" aria-checked={bid === branch} className="steps-opt" disabled={n === 0}
                  onClick={() => picked(() => setBranch(bid))}>
                  <b>{t(x.name)}{n === 0 ? <small className="branch-left branch-left--out"> · {t("дууссан")}</small> : n != null && n <= 10 && <small className="branch-left"> · {t(`${n} үлдсэн`)}</small>}</b>
                  {x.address && <span>{t(x.address)}</span>}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {branchLeft(branch) === 0 && <p className="branch-left branch-left--out steps-card__warn">{t("Энэ салбарын бялуу дууссан. Өөр салбар сонгоно уу")}</p>}
    </div>
  );
}
