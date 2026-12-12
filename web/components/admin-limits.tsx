"use client";
// Admin → Хязгаар: when orders close, how many cakes each branch can hand out in total (both days),
// and how full every branch / day / time is right now.
import { useEffect, useState } from "react";
import { branchOrder, branches, pickupDates, slotsOf } from "@/lib/catalog";
import type { Availability, Settings } from "@/lib/availability";

type Data = { settings: Settings; branch_capacity: Record<string, number>; grid: Availability };

// datetime-local works in Ulaanbaatar time (UTC+8, no daylight saving)
const toLocal = (iso: string | null) => (iso ? new Date(new Date(iso).getTime() + 8 * 3600_000).toISOString().slice(0, 16) : "");
const fromLocal = (v: string) => (v ? `${v}:00+08:00` : null);

export function LimitsTab({ onOut }: { onOut: () => void }) {
  const [data, setData] = useState<Data | null>(null);
  const [form, setForm] = useState<(Settings & { closeLocal: string; leadHours: number; caps: Record<string, string> }) | null>(null);
  const [error, setError] = useState("");
  const [flash, setFlash] = useState("");
  const [busy, setBusy] = useState(false);
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let live = true;
    fetch("/api/admin/settings", { cache: "no-store" })
      .then(async (r) => {
        const d = await r.json().catch(() => ({}));
        if (!live) return;
        if (r.status === 401) return onOut();
        if (!r.ok) return setError(d.error || "Алдаа гарлаа");
        setData(d);
        setForm({
          ...d.settings,
          closeLocal: toLocal(d.settings.close_at),
          leadHours: d.settings.slot_lead_minutes / 60,
          caps: Object.fromEntries(branchOrder.map((b) => [b, d.branch_capacity[b] != null ? String(d.branch_capacity[b]) : ""])),
        });
        setError("");
      })
      .catch(() => { if (live) setError("Сүлжээний алдаа"); });
    return () => { live = false; };
  }, [version, onOut]);

  if (!form || !data) return error ? <p className="adm-error">{error}</p> : <p className="adm-muted">Ачаалж байна…</p>;
  const set = <K extends keyof typeof form>(k: K, v: (typeof form)[K]) => setForm((f) => (f ? { ...f, [k]: v } : f));
  const int = (v: string) => (v.trim() === "" ? null : Math.max(0, Math.round(Number(v.replace(/[^\d]/g, "")))));

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true); setError("");
    const body = {
      orders_open: form.orders_open,
      close_at: fromLocal(form.closeLocal),
      slot_lead_minutes: Math.round(form.leadHours * 60),
      slot_capacity: form.slot_capacity,
      pending_hold_minutes: form.pending_hold_minutes,
      pickup_year: form.pickup_year,
      festive: form.festive,
      branch_capacity: Object.fromEntries(branchOrder.map((b) => [b, int(form.caps[b])])),
    };
    const r = await fetch("/api/admin/settings", { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
    const d = await r.json().catch(() => ({}));
    setBusy(false);
    if (r.status === 401) return onOut();
    if (!r.ok) return setError(d.error || "Хадгалж чадсангүй");
    setFlash("Хадгалагдлаа. Сайтад шууд үйлчилнэ."); setTimeout(() => setFlash(""), 5000);
    setVersion((v) => v + 1);
  };

  const g = data.grid;
  return (
    <>
      <form className="adm-editor" onSubmit={save}>
        <h2>Сайтын загвар</h2>
        <div className="adm-fields">
          <label className="adm-check adm-switch">
            <input type="checkbox" checked={form.festive !== false} onChange={(e) => set("festive", e.target.checked)} />
            <b>🎄 Шинэ жилийн загвар {form.festive !== false ? "асаалттай" : "унтраалттай"}</b>
            <span className="adm-muted adm-small">Цас, баярын өнгө. Унтраавал бүх хэрэглэгчийн сайт энгийн загвартай болно.</span>
          </label>
        </div>
        <h2>Захиалга авах хугацаа</h2>
        <div className="adm-fields">
          <label className="adm-check adm-switch">
            <input type="checkbox" checked={form.orders_open} onChange={(e) => set("orders_open", e.target.checked)} />
            <b>{form.orders_open ? "Захиалга нээлттэй" : "Захиалга хаалттай"}</b>
            <span className="adm-muted adm-small">Унтраавал сайт шууд захиалга авахаа зогсооно.</span>
          </label>
          <div className="adm-two">
            <label>Захиалга хаагдах огноо, цаг (Улаанбаатар)
              <input type="datetime-local" value={form.closeLocal} onChange={(e) => set("closeLocal", e.target.value)} />
              <span className="adm-muted adm-small">Хоосон бол зөвхөн доорх цагийн дүрмээр хаагдана.</span>
            </label>
            <label>Цаг эхлэхээс хэдэн цагийн өмнө хаагдах
              <input type="number" min={0} max={168} step={0.5} value={form.leadHours} onChange={(e) => set("leadHours", Number(e.target.value) || 0)} />
              <span className="adm-muted adm-small">Жишээ: 12 бол 12/30 09:00-ийн цаг 12/29 21:00-д хаагдана.</span>
            </label>
          </div>
          <div className="adm-two">
            <label>Бялуу авах он
              <input type="number" min={2024} max={2100} value={form.pickup_year} onChange={(e) => set("pickup_year", Number(e.target.value) || form.pickup_year)} />
            </label>
            <label>Төлөгдөөгүй захиалга байр барих хугацаа (минут)
              <input type="number" min={5} max={1440} value={form.pending_hold_minutes} onChange={(e) => set("pending_hold_minutes", Number(e.target.value) || 30)} />
            </label>
          </div>
        </div>

        <h2 style={{ marginTop: 24 }}>Салбарын нийт бялуу (12/30 + 12/31)</h2>
        <div className="adm-fields">
          <span className="adm-muted adm-small">Салбар бүр хоёр өдөрт нийт хэдэн бялуу өгөх вэ. Дүүрмэгц тэр салбарыг сонгох боломжгүй болно; цаг тус бүрд хязгаар байхгүй.</span>
          <label>Бүх салбарт (салбар бүрт нийт)
            <input inputMode="numeric" placeholder="Хоосон = хязгааргүй" value={form.slot_capacity ?? ""} onChange={(e) => set("slot_capacity", int(e.target.value) || null)} />
          </label>
          <div className="adm-caps">
            {branchOrder.map((b) => (
              <label key={b}>{branches[b].name}
                <span className="adm-muted adm-small">{g.branches[b]?.used ?? 0} захиалсан{g.branches[b]?.left != null ? ` · ${g.branches[b].left} үлдсэн` : ""}</span>
                <input inputMode="numeric" placeholder={form.slot_capacity != null ? `${form.slot_capacity} (ерөнхий)` : "хязгааргүй"}
                  value={form.caps[b]} onChange={(e) => set("caps", { ...form.caps, [b]: e.target.value.replace(/[^\d]/g, "") })} />
              </label>
            ))}
          </div>
          <span className="adm-muted adm-small">Салбарын нүдийг хоосон орхивол ерөнхий тоо үйлчилнэ. 0 бол тэр салбар захиалга авахгүй.</span>
        </div>

        {error && <p className="adm-error" role="alert">{error}</p>}
        {flash && <p className="adm-ok" role="status">{flash}</p>}
        <div className="adm-actions">
          <button className="adm-btn adm-btn--primary" disabled={busy}>{busy ? "Хадгалж байна…" : "Хадгалах"}</button>
        </div>
      </form>

      <PocketCheck />

      <div className="adm-head adm-head--sub">
        <h2 style={{ margin: 0 }}>Цаг тутмын захиалга {!g.open && <span className="adm-tag adm-tag--pending">Захиалга хаалттай</span>}</h2>
        <button className="adm-btn" onClick={() => setVersion((v) => v + 1)}>Шинэчлэх</button>
      </div>
      <p className="adm-muted adm-small">Цаг бүрт хэдэн бялуу авахаар захиалсан (төлөгдсөн + {form.pending_hold_minutes} минутын дотор төлбөр хүлээж буй). Сүүлийн багана: салбарын нийт / хязгаар.</p>
      <div className="adm-grid-wrap">
        <table className="adm-table">
          <thead>
            <tr><th>Салбар</th>{pickupDates.map((d) => slotsOf(d.value).map((t) => <th key={d.value + t}>{d.value}<br /><span className="adm-muted">{t}</span></th>))}<th>Нийт</th></tr>
          </thead>
          <tbody>
            {branchOrder.map((b) => (
              <tr key={b}>
                <th>{branches[b].name}</th>
                {pickupDates.map((d) => slotsOf(d.value).map((t) => {
                  const s = g.slots[b]?.[d.value]?.[t];
                  const full = s && s.left === 0;
                  return (
                    <td key={d.value + t} className={s?.closed ? "is-closed" : full ? "is-full" : ""} title={s?.closed ? "Хаагдсан" : full ? "Салбар дүүрсэн" : ""}>
                      {s ? s.used : "–"}
                    </td>
                  );
                }))}
                <td className={g.branches[b]?.left === 0 ? "is-full" : ""}><b>{g.branches[b]?.used ?? 0}{g.branches[b]?.cap != null ? ` / ${g.branches[b].cap}` : ""}</b></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="adm-muted adm-small"><span className="adm-key is-full" /> салбар дүүрсэн · <span className="adm-key is-closed" /> хаагдсан (цаг нь өнгөрсөн эсвэл захиалга хаалттай)</p>
    </>
  );
}

type PocketResult = {
  ok: boolean; using?: string; tries?: Record<string, string>; error?: string;
  has: { client_id: boolean; client_secret: boolean; terminal_id: boolean };
  shape?: { id_length: number; secret_length: number; spaces_trimmed: boolean };
};

/** Does Pocket accept our keys? Shows yes / no and what to do next (never the keys). */
function PocketCheck() {
  const [r, setR] = useState<PocketResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const run = async () => {
    setBusy(true); setErr("");
    const res = await fetch("/api/admin/pocket", { cache: "no-store" }).catch(() => null);
    const d = res ? await res.json().catch(() => null) : null;
    setBusy(false);
    if (!res || !res.ok || !d) return setErr("Шалгаж чадсангүй. Дахин оролдоно уу.");
    setR(d);
  };
  const label = (v?: string) => (!v ? "–" : v === "OK" ? "✅ Зөвшөөрсөн" : `❌ ${v}`);
  const next = !r ? "" : !r.has.client_id || !r.has.client_secret ? "Түлхүүр Cloudflare-д ороогүй байна: npx wrangler secret put POCKET_CLIENT_ID / POCKET_CLIENT_SECRET."
    : r.ok && !r.has.terminal_id ? "Pocket түлхүүрийг зөвшөөрлөө. Одоо npx wrangler secret put POCKET_TERMINAL_ID оруулбал сайтад Pocket гарна."
    : r.ok ? "Pocket бүрэн холбогдсон. Сайтад 100,000₮-өөс дээш захиалгад Pocket сонголт гарна."
    : r.tries?.staging === "OK" ? "Энэ бол Pocket-ийн ТУРШИЛТЫН түлхүүр байна. Pocket-оос жинхэнэ (production) түлхүүр авна уу."
    : "Pocket түлхүүрийг хүлээж авахгүй байна. Pocket-оос client идэвхжүүлж, шинэ client_secret авна уу.";
  return (
    <section className="adm-editor" style={{ marginTop: 24 }}>
      <div className="adm-head adm-head--sub" style={{ marginTop: 0 }}>
        <h2 style={{ margin: 0 }}>Pocket холболт {r && <span className={`adm-tag ${r.ok ? "adm-tag--paid" : "adm-tag--pending"}`}>{r.ok ? "Ажиллаж байна" : "Ажиллахгүй"}</span>}</h2>
        <button className="adm-btn" onClick={run} disabled={busy}>{busy ? "Шалгаж байна…" : "Шалгах"}</button>
      </div>
      {!r && !err && <p className="adm-muted adm-small">Pocket манай түлхүүрийг зөвшөөрч байгаа эсэхийг шалгана. Түлхүүр өөрөө хаана ч харагдахгүй.</p>}
      {err && <p className="adm-error">{err}</p>}
      {r && (
        <>
          <table className="adm-table" style={{ maxWidth: 560 }}>
            <tbody>
              <tr><th>Жинхэнэ сервер (production)</th><td>{label(r.tries?.production)}</td></tr>
              <tr><th>Туршилтын сервер (staging)</th><td>{label(r.tries?.staging)}</td></tr>
              <tr><th>Cloudflare-д орсон</th><td>client_id {r.has.client_id ? "✓" : "✗"} · secret {r.has.client_secret ? "✓" : "✗"} · terminal_id {r.has.terminal_id ? "✓" : "✗"}</td></tr>
              {r.shape && <tr><th>Түлхүүрийн урт</th><td>client_id {r.shape.id_length} тэмдэгт · secret {r.shape.secret_length} тэмдэгт{r.shape.spaces_trimmed ? " · илүү зай байсныг арилгасан" : ""}</td></tr>}
            </tbody>
          </table>
          <p className={r.ok ? "adm-ok" : "adm-error"} style={{ marginTop: 10 }}>{next}</p>
        </>
      )}
    </section>
  );
}
