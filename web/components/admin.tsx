"use client";
// Admin (admin.nomadd.space): sign in with e-mail, then edit, add, hide or remove cakes.
import { useCallback, useEffect, useRef, useState } from "react";
import { OrdersTab } from "./admin-orders";
import { LimitsTab } from "./admin-limits";

type Row = {
  id: number; slug: string; name: string; sizes: number[]; price15: number | null; price21: number | null;
  photo: string; gallery: string[]; code: string | null; feature_mn: string | null; feature_en: string | null;
  sort: number; hidden: boolean; stock: number | null; updated_at: string; updated_by: string | null;
};
type Draft = Omit<Row, "id" | "updated_at" | "updated_by"> & { id: number | null };

const SITE = "https://nomadd.space";
const photoSrc = (p: string) => (/^https:\/\//.test(p) ? p : "/assets/" + p);
const money = (n: number | null) => (n == null ? "—" : n.toLocaleString("en-US") + "₮");
const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40);

async function api<T>(url: string, init?: RequestInit & { json?: unknown }): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: init?.json !== undefined ? { "content-type": "application/json" } : undefined,
    body: init?.json !== undefined ? JSON.stringify(init.json) : init?.body,
    cache: "no-store",
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(data.error || "Алдаа гарлаа (" + res.status + ")"), { status: res.status });
  return data as T;
}

export function AdminApp() {
  const [me, setMe] = useState<string | null | undefined>(undefined); // undefined = checking
  const [note, setNote] = useState("");
  const signedOut = useCallback(() => setMe(null), []);

  useEffect(() => {
    (async () => {
      // Back from the e-mailed link: …/?t=<token>
      const token = new URLSearchParams(location.search).get("t");
      if (token) {
        history.replaceState(null, "", location.pathname); // the token is single-use; keep it out of history
        try {
          const r = await api<{ email: string }>("/api/admin/verify", { method: "POST", json: { token } });
          setMe(r.email);
          return;
        } catch (e) { setNote((e as Error).message); }
      }
      try { setMe((await api<{ email: string | null }>("/api/admin/me")).email); } catch { setMe(null); }
    })();
  }, []);

  if (me === undefined) return <main className="adm-center"><p className="adm-muted">Ачаалж байна…</p></main>;
  if (!me) return <Login note={note} onIn={setMe} />;
  return <Dashboard me={me} onOut={signedOut} />;
}

// ---------- Sign in ----------
function Login({ note, onIn }: { note: string; onIn: (email: string) => void }) {
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(note);
  const [err, setErr] = useState(!!note);

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const r = await api<{ message: string }>("/api/admin/login", { method: "POST", json: { email } });
      setSent(true); setMsg(r.message); setErr(false);
    } catch (x) { setMsg((x as Error).message); setErr(true); }
    setBusy(false);
  };
  const verify = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const r = await api<{ email: string }>("/api/admin/verify", { method: "POST", json: { email, code } });
      onIn(r.email);
    } catch (x) { setMsg((x as Error).message); setErr(true); }
    setBusy(false);
  };

  return (
    <main className="adm-center">
      <div className="adm-login">
        <img className="adm-logo" src="/assets/namu-logo.png" alt="coffee namu" width={69} height={40} />
        <h1>Админ</h1>
        {!sent ? (
          <form onSubmit={send}>
            <label>Имэйл
              <input type="email" required autoFocus autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
            </label>
            <button className="adm-btn adm-btn--primary" disabled={busy}>{busy ? "Илгээж байна…" : "Нэвтрэх код авах"}</button>
          </form>
        ) : (
          <form onSubmit={verify}>
            <p className="adm-muted">Имэйлд ирсэн 6 оронтой кодыг оруулна уу, эсвэл имэйл дэх «Нэвтрэх» товч дээр дарна уу.</p>
            <label>Код
              <input inputMode="numeric" autoComplete="one-time-code" autoFocus maxLength={6} pattern="\d{6}" value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))} />
            </label>
            <button className="adm-btn adm-btn--primary" disabled={busy || code.length < 6}>Баталгаажуулах</button>
            <button type="button" className="adm-link" onClick={() => { setSent(false); setCode(""); setMsg(""); }}>Өөр имэйл / шинэ код авах</button>
          </form>
        )}
        {msg && <p className={err ? "adm-error" : "adm-ok"} role="status">{msg}</p>}
      </div>
    </main>
  );
}

// ---------- Signed in: Orders | Cakes ----------
function Dashboard({ me, onOut }: { me: string; onOut: () => void }) {
  const [tab, setTab] = useState<"orders" | "cakes" | "limits">("orders");
  const logout = async () => { await api("/api/admin/logout", { method: "POST" }).catch(() => {}); onOut(); };
  return (
    <div className="adm-page">
      <header className="adm-bar">
        <img className="adm-logo" src="/assets/namu-logo.png" alt="coffee namu" width={52} height={30} />
        <nav className="adm-tabs" role="tablist">
          <button role="tab" aria-selected={tab === "orders"} onClick={() => setTab("orders")}>Захиалга</button>
          <button role="tab" aria-selected={tab === "cakes"} onClick={() => setTab("cakes")}>Бялуу</button>
          <button role="tab" aria-selected={tab === "limits"} onClick={() => setTab("limits")}>Хязгаар</button>
        </nav>
        <span className="adm-bar__me">{me}</span>
        <a className="adm-btn" href={SITE + "/mn/cakes"} target="_blank" rel="noreferrer">Сайт үзэх ↗</a>
        <button className="adm-btn" onClick={logout}>Гарах</button>
      </header>
      <main className="adm-main">
        {tab === "orders" ? <OrdersTab onOut={onOut} /> : tab === "cakes" ? <CakesTab onOut={onOut} /> : <LimitsTab onOut={onOut} />}
      </main>
    </div>
  );
}

// ---------- Cakes ----------
function CakesTab({ onOut }: { onOut: () => void }) {
  const [rows, setRows] = useState<Row[] | null>(null);
  const [taken, setTaken] = useState<Record<string, number>>({});
  const [error, setError] = useState("");
  const [editing, setEditing] = useState<Draft | null>(null);
  const [flash, setFlash] = useState("");

  const [version, setVersion] = useState(0);
  const load = () => setVersion((v) => v + 1);
  useEffect(() => {
    let live = true;
    api<{ cakes: Row[]; taken: Record<string, number> }>("/api/admin/cakes")
      .then((r) => { if (live) { setRows(r.cakes); setTaken(r.taken || {}); setError(""); } })
      .catch((e) => { if (!live) return; if (e.status === 401) onOut(); else setError(e.message); });
    return () => { live = false; };
  }, [version, onOut]);

  const saved = (text: string) => { setEditing(null); setFlash(text); load(); setTimeout(() => setFlash(""), 5000); };

  // Menu order: ↑ ↓ buttons, or drag a card on a computer. Saved at once; the site follows in ~10 s.
  const [moving, setMoving] = useState(false);
  const dragFrom = useRef<number | null>(null);
  const [dragOver, setDragOver] = useState<number | null>(null);
  const move = async (from: number, to: number) => {
    if (!rows || moving || from === to || to < 0 || to >= rows.length) return;
    const next = [...rows];
    const [r] = next.splice(from, 1);
    next.splice(to, 0, r);
    setRows(next.map((x, i) => ({ ...x, sort: i + 1 })));
    setMoving(true);
    try {
      await api("/api/admin/cakes", { method: "PATCH", json: { order: next.map((x) => x.id) } });
      setFlash("Дараалал хадгалагдлаа. Сайтад 10 орчим секундэд харагдана.");
      setTimeout(() => setFlash(""), 4000);
    } catch (e) {
      if ((e as { status?: number }).status === 401) onOut(); else setError((e as Error).message);
      load();
    } finally { setMoving(false); }
  };

  const blank = (): Draft => ({
    id: null, slug: "", name: "", sizes: [21], price15: 89800, price21: null, photo: "", gallery: [], code: null,
    feature_mn: null, feature_en: null, sort: (rows?.reduce((m, r) => Math.max(m, r.sort), -1) ?? -1) + 1, hidden: false, stock: null,
  });

  return (
      <>
        <div className="adm-head">
          <h1>Бялуунууд {rows && <span className="adm-muted">({rows.length})</span>}</h1>
          <button className="adm-btn adm-btn--primary" onClick={() => setEditing(blank())} disabled={!!editing}>+ Шинэ бялуу</button>
        </div>
        <p className="adm-muted">Хадгалсан өөрчлөлт сайтад 10 орчим секундэд харагдана. Үнийг төгрөгөөр бичнэ. Дарааллыг ↑ ↓ товчоор эсвэл картыг чирж солино: сайт дээрх байрлал ч дагаж солигдоно.</p>
        {flash && <p className="adm-ok" role="status">{flash}</p>}
        {error && <p className="adm-error">{error}</p>}

        {editing && editing.id === null && <Editor draft={editing} onCancel={() => setEditing(null)} onSaved={saved} />}

        {!rows ? <p className="adm-muted">Ачаалж байна…</p> : (
          <ul className="adm-list">
            {rows.map((r, i) => (
              <li key={r.id} className={"adm-card" + (r.hidden ? " is-hidden" : "") + (dragOver === i ? " is-over" : "")}
                draggable={!editing && !moving}
                onDragStart={(e) => { dragFrom.current = i; e.dataTransfer.effectAllowed = "move"; }}
                onDragOver={(e) => { if (dragFrom.current === null) return; e.preventDefault(); setDragOver(i); }}
                onDragLeave={() => setDragOver((o) => (o === i ? null : o))}
                onDrop={(e) => { e.preventDefault(); const f = dragFrom.current; dragFrom.current = null; setDragOver(null); if (f !== null) move(f, i); }}
                onDragEnd={() => { dragFrom.current = null; setDragOver(null); }}>
                {editing?.id === r.id ? (
                  <Editor draft={editing} onCancel={() => setEditing(null)} onSaved={saved} />
                ) : (
                  <div className="adm-card__row">
                    <div className="adm-move">
                      <button className="adm-btn adm-btn--sm" aria-label={r.name + " дээш"} title="Дээш" disabled={i === 0 || moving || !!editing} onClick={() => move(i, i - 1)}>↑</button>
                      <span className="adm-move__n">{i + 1}</span>
                      <button className="adm-btn adm-btn--sm" aria-label={r.name + " доош"} title="Доош" disabled={i === rows.length - 1 || moving || !!editing} onClick={() => move(i, i + 1)}>↓</button>
                    </div>
                    <img src={photoSrc(r.photo)} draggable={false} alt="" width={72} height={72} />
                    <div className="adm-card__text">
                      <b>{r.name}</b> {r.hidden && <span className="adm-tag">Нуусан</span>}
                      <span className="adm-muted">
                        {r.sizes.includes(15) && <>15 см: {money(r.price15)} </>}
                        {r.sizes.includes(21) && <>21 см: {money(r.price21)}</>}
                      </span>
                      <span className={"adm-small " + (r.stock != null && (taken[r.id] ?? 0) >= r.stock ? "adm-error" : "adm-muted")}>
                        Захиалсан {taken[r.id] ?? 0}{r.stock != null ? ` / ${r.stock} · үлдсэн ${Math.max(r.stock - (taken[r.id] ?? 0), 0)}` : " · хязгааргүй"}
                      </span>
                      <span className="adm-muted adm-small">/{r.slug}{r.updated_by ? ` · ${r.updated_by}` : ""}</span>
                    </div>
                    <button className="adm-btn" onClick={() => setEditing({ ...r })} disabled={!!editing}>Засах</button>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </>
  );
}

function Editor({ draft, onCancel, onSaved }: { draft: Draft; onCancel: () => void; onSaved: (msg: string) => void }) {
  const isNew = draft.id === null;
  const [d, setD] = useState<Draft>(draft);
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [err, setErr] = useState("");
  const slugTouched = useRef(!isNew);
  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setD((x) => ({ ...x, [k]: v }));
  const num = (v: string) => (v.trim() === "" ? null : Math.round(Number(v.replace(/[^\d]/g, ""))));

  const toggleSize = (s: number) =>
    set("sizes", d.sizes.includes(s) ? d.sizes.filter((x) => x !== s) : [...d.sizes, s].sort((a, b) => a - b));

  const upload = async (file: File | undefined, extra = false) => {
    if (!file) return;
    setUploading(true); setErr("");
    try {
      const fd = new FormData();
      fd.append("file", file);
      const r = await api<{ url: string }>("/api/admin/photo", { method: "POST", body: fd });
      if (extra) setD((x) => ({ ...x, gallery: [...(x.gallery ?? []), r.url] }));
      else set("photo", r.url);
    } catch (e) { setErr((e as Error).message); }
    setUploading(false);
  };
  const gallery = d.gallery ?? [];
  const moveExtra = (i: number, by: number) => {
    const g = [...gallery]; const j = i + by;
    if (j < 0 || j >= g.length) return;
    [g[i], g[j]] = [g[j], g[i]]; set("gallery", g);
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true); setErr("");
    const { id, ...body } = d;
    try {
      await api(isNew ? "/api/admin/cakes" : `/api/admin/cakes/${id}`, { method: isNew ? "POST" : "PUT", json: body });
      onSaved(`«${d.name}» хадгалагдлаа`);
    } catch (x) { setErr((x as Error).message); setBusy(false); }
  };

  const remove = async () => {
    if (!confirm(`«${d.name}»-г бүр мөсөн устгах уу? Түр нуух бол "Сайтад харуулахгүй"-г сонгоод хадгална уу.`)) return;
    setBusy(true);
    try { await api(`/api/admin/cakes/${d.id}`, { method: "DELETE" }); onSaved(`«${d.name}» устгагдлаа`); }
    catch (x) { setErr((x as Error).message); setBusy(false); }
  };

  return (
    <form className="adm-editor" onSubmit={save}>
      <h2>{isNew ? "Шинэ бялуу" : d.name || "Бялуу"}</h2>
      <div className="adm-grid">
        <div className="adm-photo">
          {d.photo ? <img src={photoSrc(d.photo)} alt="" /> : <div className="adm-photo__empty">Зураг алга</div>}
          <label className="adm-btn">
            {uploading ? "Хуулж байна…" : d.photo ? "Зураг солих" : "Зураг оруулах"}
            <input type="file" accept="image/png,image/jpeg,image/webp" hidden disabled={uploading}
              onChange={(e) => { upload(e.target.files?.[0]); e.target.value = ""; }} />
          </label>
          <span className="adm-muted adm-small">Үндсэн зураг: жагсаалт болон бялууны хуудсанд эхэнд харагдана. Босоо (3:4) PNG/JPG/WEBP, 5 MB хүртэл.</span>

          <div className="adm-gallery">
            <b className="adm-small">Нэмэлт зургууд ({gallery.length}/8)</b>
            {gallery.map((p, i) => (
              <div className="adm-gallery__item" key={p + i}>
                <img src={photoSrc(p)} alt="" />
                <div className="adm-gallery__tools">
                  <button type="button" className="adm-btn adm-btn--sm" aria-label="Өмнө нь" disabled={i === 0} onClick={() => moveExtra(i, -1)}>←</button>
                  <button type="button" className="adm-btn adm-btn--sm" aria-label="Дараа нь" disabled={i === gallery.length - 1} onClick={() => moveExtra(i, 1)}>→</button>
                  <button type="button" className="adm-btn adm-btn--sm" aria-label="Хасах" onClick={() => set("gallery", gallery.filter((_, k) => k !== i))}>✕</button>
                </div>
              </div>
            ))}
            {gallery.length < 8 && (
              <label className="adm-btn">
                {uploading ? "Хуулж байна…" : "+ Нэмэлт зураг"}
                <input type="file" accept="image/png,image/jpeg,image/webp" hidden disabled={uploading}
                  onChange={(e) => { upload(e.target.files?.[0], true); e.target.value = ""; }} />
              </label>
            )}
          </div>
        </div>

        <div className="adm-fields">
          <label>Нэр
            <input required maxLength={60} value={d.name} onChange={(e) => {
              const name = e.target.value;
              setD((x) => ({ ...x, name, slug: slugTouched.current ? x.slug : slugify(name) }));
            }} />
          </label>
          <label>Холбоос нэр (сайтын хаяг: /cakes/<b>{d.slug || "…"}</b>)
            <input required maxLength={40} pattern="[a-z0-9]+(-[a-z0-9]+)*" value={d.slug}
              onChange={(e) => { slugTouched.current = true; set("slug", e.target.value.toLowerCase()); }} />
            {!isNew && <span className="adm-muted adm-small">Өөрчилвөл хуучин холбоосууд ажиллахаа болино.</span>}
          </label>

          <fieldset>
            <legend>Хэмжээ ба үнэ (₮)</legend>
            {[15, 21].map((s) => {
              const k = s === 15 ? "price15" : "price21";
              const on = d.sizes.includes(s);
              return (
                <div className="adm-size" key={s}>
                  <label className="adm-check"><input type="checkbox" checked={on} onChange={() => toggleSize(s)} /> {s} см ({s === 15 ? "4–5" : "8–10"} зүсэм)</label>
                  <input inputMode="numeric" placeholder="Үнэ" required={on} disabled={!on} aria-label={`${s} см-ийн үнэ`}
                    value={d[k] ?? ""} onChange={(e) => set(k, num(e.target.value))} />
                </div>
              );
            })}
          </fieldset>

          <div className="adm-two">
            <label>Бүтээгдэхүүний код
              <input maxLength={20} value={d.code ?? ""} onChange={(e) => set("code", e.target.value || null)} />
            </label>
            <label>Дараалал (бага нь эхэнд)
              <input type="number" min={-999} max={999} value={d.sort} onChange={(e) => set("sort", Number(e.target.value) || 0)} />
            </label>
          </div>

          <label>Нийт тоо ширхэг (бүх салбар, бүх хэмжээ)
            <input inputMode="numeric" placeholder="Хоосон = хязгааргүй" value={d.stock ?? ""} onChange={(e) => set("stock", num(e.target.value))} />
            <span className="adm-muted adm-small">Захиалга энэ тоонд хүрэхэд сайт дээр «Дууссан» гэж харагдана.</span>
          </label>

          <label>Онцлог, шинж чанар (Монгол)
            <textarea rows={3} maxLength={1000} value={d.feature_mn ?? ""} onChange={(e) => set("feature_mn", e.target.value || null)} />
          </label>
          <label>Онцлог (English)
            <textarea rows={3} maxLength={1000} value={d.feature_en ?? ""} onChange={(e) => set("feature_en", e.target.value || null)} />
          </label>

          <label className="adm-check"><input type="checkbox" checked={d.hidden} onChange={(e) => set("hidden", e.target.checked)} /> Сайтад харуулахгүй (нуух)</label>
        </div>
      </div>

      {err && <p className="adm-error" role="alert">{err}</p>}
      <div className="adm-actions">
        <button className="adm-btn adm-btn--primary" disabled={busy || uploading || !d.photo}>{busy ? "Хадгалж байна…" : "Хадгалах"}</button>
        <button type="button" className="adm-btn" onClick={onCancel} disabled={busy}>Болих</button>
        {!isNew && <button type="button" className="adm-btn adm-btn--danger" onClick={remove} disabled={busy}>Устгах</button>}
      </div>
    </form>
  );
}
