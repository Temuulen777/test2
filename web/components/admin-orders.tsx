"use client";
// Admin → Захиалга: who ordered what, for which branch / day / time; prep counts; "handed" mark; CSV.
import { useEffect, useMemo, useState } from "react";
import { branchOrder, branches, pickupDates, timeSlots } from "@/lib/catalog";

type Item = { cake_name: string; size: number; qty: number; unit_price: number };
type Order = {
  id: string; created_at: string; status: "pending" | "paid" | "cancelled" | "expired"; lang: string;
  customer_name: string; phone: string; phone2: string | null; email: string | null; confirmation_sent_at: string | null; branch_id: string;
  pickup_date: string; pickup_time: string; total: number; byl_checkout_id: string | null;
  paid_at: string | null; handed_at: string | null; handed_by: string | null; order_items: Item[];
};

const money = (n: number) => n.toLocaleString("en-US") + "₮";
const when = (iso: string | null) =>
  iso ? new Date(iso).toLocaleString("mn-MN", { timeZone: "Asia/Ulaanbaatar", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }) : "";
const STATUS: Record<Order["status"], string> = { paid: "Төлөгдсөн", pending: "Төлөгдөөгүй", cancelled: "Цуцлагдсан", expired: "Хугацаа дууссан" };
const branchName = (id: string) => branches[id]?.name ?? "Салбар " + id;

export function OrdersTab({ onOut }: { onOut: () => void }) {
  const [status, setStatus] = useState("paid");
  const [branch, setBranch] = useState("");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [q, setQ] = useState("");
  const [handed, setHanded] = useState(""); // "" all, "no" not yet, "yes" handed
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [error, setError] = useState("");
  const [version, setVersion] = useState(0);
  const [busy, setBusy] = useState<string | null>(null);

  useEffect(() => {
    let live = true;
    const t = setTimeout(() => {
      const p = new URLSearchParams({ status });
      if (branch) p.set("branch", branch);
      if (date) p.set("date", date);
      if (time) p.set("time", time);
      if (q.replace(/\D/g, "").length >= 3) p.set("q", q);
      fetch("/api/admin/orders?" + p, { cache: "no-store" })
        .then(async (r) => {
          const d = await r.json().catch(() => ({}));
          if (!live) return;
          if (r.status === 401) return onOut();
          if (!r.ok) return setError(d.error || "Алдаа гарлаа");
          setOrders(d.orders); setError("");
        })
        .catch(() => { if (live) setError("Сүлжээний алдаа"); });
    }, 250);
    return () => { live = false; clearTimeout(t); };
  }, [status, branch, date, time, q, version, onOut]);

  const shown = useMemo(
    () => (orders ?? []).filter((o) => (handed === "yes" ? !!o.handed_at : handed === "no" ? !o.handed_at : true)),
    [orders, handed],
  );

  // What to prepare: cakes × size for the orders shown
  const prep = useMemo(() => {
    const m = new Map<string, number>();
    for (const o of shown) for (const i of o.order_items) {
      const k = `${i.cake_name} · ${i.size} см`;
      m.set(k, (m.get(k) || 0) + i.qty);
    }
    return [...m.entries()].sort((a, b) => a[0].localeCompare(b[0]));
  }, [shown]);
  const sum = shown.reduce((s, o) => s + o.total, 0);

  const mark = async (o: Order, on: boolean) => {
    setBusy(o.id);
    const r = await fetch(`/api/admin/orders/${o.id}`, {
      method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ handed: on }),
    });
    const d = await r.json().catch(() => ({}));
    if (r.ok) setOrders((xs) => xs?.map((x) => (x.id === o.id ? { ...x, ...d.order } : x)) ?? null);
    else setError(d.error || "Алдаа гарлаа");
    setBusy(null);
  };

  const csv = () => {
    const cell = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const head = ["Захиалга", "Огноо", "Төлөв", "Нэр", "Утас", "Утас 2", "Имэйл", "Салбар", "Авах өдөр", "Авах цаг", "Бялуу", "Дүн", "Олгосон"];
    const rows = shown.map((o) => [
      o.id.slice(0, 8), when(o.created_at), STATUS[o.status], o.customer_name, o.phone, o.phone2, o.email, branchName(o.branch_id),
      o.pickup_date, o.pickup_time, o.order_items.map((i) => `${i.cake_name} ${i.size}см ×${i.qty}`).join("; "), o.total, o.handed_at ? when(o.handed_at) : "",
    ]);
    const text = "﻿" + [head, ...rows].map((r) => r.map(cell).join(",")).join("\r\n"); // BOM: Excel reads Cyrillic
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([text], { type: "text/csv;charset=utf-8" }));
    a.download = `zahialga-${branch ? "salbar" + branch + "-" : ""}${date.replace("/", "-") || "buh"}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  return (
    <>
      <div className="adm-filters">
        <select value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Төлөв">
          <option value="paid">Төлөгдсөн</option>
          <option value="pending">Төлөгдөөгүй</option>
          <option value="all">Бүгд</option>
        </select>
        <select value={branch} onChange={(e) => setBranch(e.target.value)} aria-label="Салбар">
          <option value="">Бүх салбар</option>
          {branchOrder.map((id) => <option key={id} value={id}>{branchName(id)}</option>)}
        </select>
        <select value={date} onChange={(e) => setDate(e.target.value)} aria-label="Өдөр">
          <option value="">Бүх өдөр</option>
          {pickupDates.map((d) => <option key={d.value} value={d.value}>{d.label}</option>)}
        </select>
        <select value={time} onChange={(e) => setTime(e.target.value)} aria-label="Цаг">
          <option value="">Бүх цаг</option>
          {timeSlots.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <select value={handed} onChange={(e) => setHanded(e.target.value)} aria-label="Олгосон эсэх">
          <option value="">Олгосон ба олгоогүй</option>
          <option value="no">Олгоогүй</option>
          <option value="yes">Олгосон</option>
        </select>
        <input type="search" inputMode="numeric" placeholder="Утсаар хайх" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Утсаар хайх" />
      </div>

      <div className="adm-head adm-head--sub">
        <p className="adm-muted">{orders ? `${shown.length} захиалга · ${money(sum)}` : "Ачаалж байна…"}</p>
        <div className="adm-actions adm-actions--tight">
          <button className="adm-btn" onClick={() => setVersion((v) => v + 1)}>Шинэчлэх</button>
          <button className="adm-btn" onClick={csv} disabled={!shown.length}>CSV татах</button>
        </div>
      </div>
      {error && <p className="adm-error">{error}</p>}

      {prep.length > 0 && (
        <details className="adm-prep" open>
          <summary>Бэлдэх бялуу ({prep.reduce((s, [, n]) => s + n, 0)} ш)</summary>
          <ul>{prep.map(([k, n]) => <li key={k}><span>{k}</span><b>{n}</b></li>)}</ul>
        </details>
      )}

      <ul className="adm-list">
        {shown.map((o) => (
          <li key={o.id} className={"adm-card adm-order" + (o.handed_at ? " is-handed" : "")}>
            <div className="adm-order__top">
              <b>{o.customer_name}</b>
              <a href={`tel:${o.phone}`}>{o.phone}</a>
              {o.phone2 && <a className="adm-muted" href={`tel:${o.phone2}`}>{o.phone2}</a>}
              {o.email && <a className="adm-muted" href={`mailto:${o.email}`} title={o.confirmation_sent_at ? "Баталгаа илгээсэн " + when(o.confirmation_sent_at) : "Баталгаа илгээгдээгүй"}>{o.email}{o.confirmation_sent_at ? " ✉️" : ""}</a>}
              <span className={"adm-tag adm-tag--" + o.status}>{STATUS[o.status]}</span>
              {o.handed_at && <span className="adm-tag adm-tag--handed">Олгосон {when(o.handed_at)}</span>}
            </div>
            <div className="adm-order__pick">📍 {branchName(o.branch_id)} · {o.pickup_date} · {o.pickup_time}</div>
            <ul className="adm-order__items">
              {o.order_items.map((i, k) => <li key={k}>{i.cake_name} · {i.size} см × {i.qty} <span className="adm-muted">{money(i.unit_price * i.qty)}</span></li>)}
            </ul>
            <div className="adm-order__foot">
              <b>{money(o.total)}</b>
              <span className="adm-muted adm-small">#{o.id.slice(0, 8)} · {when(o.created_at)}{o.byl_checkout_id ? ` · BYL ${o.byl_checkout_id}` : ""}{o.handed_by ? ` · ${o.handed_by}` : ""}</span>
              {o.status === "paid" && (
                o.handed_at
                  ? <button className="adm-btn" disabled={busy === o.id} onClick={() => confirm("Олгосон тэмдгийг болиулах уу?") && mark(o, false)}>Болиулах</button>
                  : <button className="adm-btn adm-btn--primary" disabled={busy === o.id} onClick={() => mark(o, true)}>Олгосон</button>
              )}
            </div>
          </li>
        ))}
      </ul>
      {orders && !shown.length && <p className="adm-muted">Захиалга алга.</p>}
    </>
  );
}
