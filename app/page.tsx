"use client";

import { useEffect, useState } from "react";
import {
  CURRENCIES, Invoice, LineItem, Mode, fmtDate, loadHistory, money, newInvoice, newItem,
  nextNumber, saveHistory, totals,
} from "@/lib/invoice";
import { downloadPdf } from "@/lib/pdf"; import { saveProfile, withProfile } from "@/lib/profile"; import MetaField from "@/components/MetaField"; import ClientPicker from "@/components/ClientPicker"; import AccentPicker from "@/components/AccentPicker"; import AuthButton from "@/components/AuthButton"; import { useCloudSync } from "@/lib/useCloudSync";

const DRAFT_KEY = "invoice-draft";
const input = "w-full rounded border border-gray-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none";
const label = "text-xs font-medium text-gray-500";

export default function Home() {
  const [inv, setInv] = useState<Invoice | null>(null);
  const [history, setHistory] = useState<Invoice[]>([]);
  const [showHistory, setShowHistory] = useState(false); const cloud = useCloudSync(setHistory);

  // Load saved draft + history once in the browser
  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    const h = loadHistory();
    setHistory(h);
    try {
      const d = localStorage.getItem(DRAFT_KEY);
      setInv(d ? JSON.parse(d) : withProfile(newInvoice(nextNumber(h))));
    } catch {
      setInv(withProfile(newInvoice(nextNumber(h))));
    }
  }, []);
  /* eslint-enable react-hooks/set-state-in-effect */

  // Autosave draft
  useEffect(() => {
    if (inv) localStorage.setItem(DRAFT_KEY, JSON.stringify(inv));
  }, [inv]);

  if (!inv) return <main className="p-10 text-gray-500">Loading…</main>;

  const t = totals(inv);
  const c = (v: number) => money(v, inv.currency);
  const set = <K extends keyof Invoice>(k: K, v: Invoice[K]) => setInv({ ...inv, [k]: v });
  const setItem = (id: string, patch: Partial<LineItem>) =>
    set("items", inv.items.map((i) => (i.id === id ? { ...i, ...patch } : i)));

  const onLogo = (f?: File) => {
    if (!f) return;
    if (f.size > 1_000_000) return alert("Please use a logo under 1 MB.");
    const r = new FileReader();
    r.onload = () => set("logo", r.result as string);
    r.readAsDataURL(f);
  };

  const onDownload = () => {
    downloadPdf(inv); saveProfile(inv);
    const saved = { ...inv, updatedAt: Date.now() };
    const list = [saved, ...history.filter((h) => h.id !== inv.id)]; cloud.push(saved);
    setHistory(list);
    saveHistory(list);
  };

  const onNew = () => setInv(withProfile(newInvoice(nextNumber(history), inv.currency)));

  const onDelete = (id: string) => {
    const list = history.filter((h) => h.id !== id); cloud.remove(id);
    setHistory(list);
    saveHistory(list);
  };

  return (
    <div className="min-h-screen">
      <header className="border-b bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
          <span className="text-lg font-bold text-emerald-600">InvoiceMaker</span>
          <nav className="flex gap-4 text-sm text-gray-600">
            <AuthButton user={cloud.user} /><button onClick={onNew} className="hover:text-gray-900">New Invoice</button>
            <button onClick={() => setShowHistory(true)} className="hover:text-gray-900">
              History ({history.length})
            </button>
          </nav>
        </div>
      </header>

      <main className="mx-auto grid max-w-6xl gap-6 px-4 py-8 lg:grid-cols-[1fr_240px]">
        {/* ---------- Invoice paper ---------- */}
        <section className="rounded-lg bg-white p-6 shadow-sm md:p-10">
          <div className="flex flex-col gap-6 md:flex-row md:justify-between">
            {/* Logo */}
            <div>
              {inv.logo ? (
                <div className="relative w-fit">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={inv.logo} alt="Logo" className="max-h-24 max-w-[200px] object-contain" />
                  <button onClick={() => set("logo", null)} className="absolute -right-2 -top-2 rounded-full bg-gray-700 px-2 text-xs text-white">×</button>
                </div>
              ) : (
                <label className="flex h-24 w-48 cursor-pointer items-center justify-center rounded border-2 border-dashed border-gray-300 text-sm text-gray-400 hover:border-emerald-400">
                  + Add Your Logo
                  <input type="file" accept="image/png,image/jpeg" className="hidden" onChange={(e) => onLogo(e.target.files?.[0])} />
                </label>
              )}
            </div>
            <div className="text-right">
              <h1 className="text-4xl font-light tracking-wide">INVOICE</h1>
              <div className="mt-2 flex items-center justify-end gap-1">
                <span className="text-gray-400">#</span>
                <input className={`${input} w-32 text-right`} value={inv.number} onChange={(e) => set("number", e.target.value)} />
              </div>
            </div>
          </div>

          <div className="mt-8 grid gap-6 md:grid-cols-2">
            <div className="space-y-4">
              <textarea rows={3} className={input} placeholder="Who is this from? (your business name, address)" value={inv.from} onChange={(e) => set("from", e.target.value)} /><input className={input} placeholder="Tax ID / EIN / GST (optional)" value={inv.taxId ?? ""} onChange={(e) => set("taxId", e.target.value)} />
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <ClientPicker history={history} onPick={(c) => setInv({ ...inv, billTo: c.billTo, shipTo: c.shipTo })} />
                  <textarea rows={3} className={input} placeholder="Who is this to?" value={inv.billTo} onChange={(e) => set("billTo", e.target.value)} />
                </div>
                <div>
                  <p className={`${label} flex h-6 items-center`}>Ship To</p>
                  <textarea rows={3} className={input} placeholder="(optional)" value={inv.shipTo} onChange={(e) => set("shipTo", e.target.value)} />
                </div>
              </div>
            </div>
            <div className="space-y-2">
              {([
                ["Date", "date", "date"],
                ["Payment Terms", "paymentTerms", "text"],
                ["Due Date", "dueDate", "date"],
                ["PO Number", "poNumber", "text"],
              ] as const).map(([lbl, key, type]) => (
                <div key={key} className="grid grid-cols-[120px_1fr] items-center gap-2">
                  <span className="text-right text-sm text-gray-500">{lbl}</span>
                  <MetaField field={key} type={type} inv={inv} onChange={setInv} />
                </div>
              ))}
            </div>
          </div>

          {/* Line items */}
          <div className="mt-8">
            <div className="hidden grid-cols-[1fr_90px_120px_120px_32px] gap-2 rounded-t px-3 py-2 text-sm text-white md:grid" style={{ backgroundColor: inv.accent ?? "#1f2937" }}>
              <span>Item</span><span className="text-right">Quantity</span><span className="text-right">Rate</span><span className="text-right">Amount</span><span />
            </div>
            {inv.items.map((it) => (
              <div key={it.id} className="grid grid-cols-[1fr_90px_120px_120px_32px] items-center gap-2 border-b px-1 py-2">
                <input className={input} placeholder="Description of item/service..." value={it.description} onChange={(e) => setItem(it.id, { description: e.target.value })} />
                <input type="number" step="any" min="0" className={`${input} text-right`} value={it.quantity} onChange={(e) => setItem(it.id, { quantity: Number(e.target.value) || 0 })} />
                <input type="number" step="any" min="0" className={`${input} text-right`} value={it.rate} onChange={(e) => setItem(it.id, { rate: Number(e.target.value) || 0 })} />
                <span className="text-right text-sm">{c(it.quantity * it.rate)}</span>
                <button title="Remove" onClick={() => set("items", inv.items.filter((i) => i.id !== it.id))} className="text-gray-400 hover:text-red-500" disabled={inv.items.length === 1}>×</button>
              </div>
            ))}
            <button onClick={() => set("items", [...inv.items, newItem()])} className="mt-3 rounded border border-emerald-500 px-3 py-1.5 text-sm text-emerald-600 hover:bg-emerald-50">
              + Line Item
            </button>
          </div>

          {/* Notes + totals */}
          <div className="mt-8 grid gap-8 md:grid-cols-2">
            <div className="space-y-4">
              <div>
                <p className={label}>Notes</p>
                <textarea rows={3} className={input} placeholder="Notes - any relevant information" value={inv.notes} onChange={(e) => set("notes", e.target.value)} />
              </div>
              <div>
                <p className={label}>Terms</p>
                <textarea rows={3} className={input} placeholder="Terms and conditions - late fees, payment methods" value={inv.terms} onChange={(e) => set("terms", e.target.value)} />
              </div>
            </div>
            <div className="space-y-2 text-sm">
              <Row label="Subtotal">{c(t.subtotal)}</Row>
              <ModeRow name="Discount" mode={inv.discountMode} value={inv.discount}
                onMode={(m) => set("discountMode", m)} onValue={(v) => set("discount", v)} />
              <ModeRow name="Tax" mode={inv.taxMode} value={inv.tax}
                onMode={(m) => set("taxMode", m)} onValue={(v) => set("tax", v)} />
              <Row label={
                <label className="flex items-center gap-2">
                  <input type="checkbox" checked={inv.shippingOn} onChange={(e) => set("shippingOn", e.target.checked)} /> Shipping
                </label>}>
                {inv.shippingOn && <input type="number" step="any" min="0" className={`${input} w-32 text-right`} value={inv.shipping} onChange={(e) => set("shipping", Number(e.target.value) || 0)} />}
              </Row>
              <Row label="Total"><b>{c(t.total)}</b></Row>
              <Row label="Amount Paid">
                <input type="number" step="any" min="0" className={`${input} w-32 text-right`} value={inv.amountPaid} onChange={(e) => set("amountPaid", Number(e.target.value) || 0)} />
              </Row>
              <Row label={<b>Balance Due</b>}><b className="text-lg">{c(t.balance)}</b></Row>
            </div>
          </div>
        </section>

        {/* ---------- Sidebar ---------- */}
        <aside className="space-y-4">
          <button onClick={onDownload} className="w-full rounded bg-emerald-600 py-3 font-semibold text-white hover:bg-emerald-700">
            ⬇ Download Invoice
          </button>
          <div>
            <p className={label}>Currency</p>
            <select className={input} value={inv.currency} onChange={(e) => set("currency", e.target.value)}>
              {CURRENCIES.map((cur) => <option key={cur}>{cur}</option>)}
            </select>
          </div>
          <AccentPicker value={inv.accent} onChange={(c) => set("accent", c)} /><button onClick={() => { const u = downloadPdf(inv, true); if (u) window.open(u, "_blank"); }} className="w-full rounded border border-emerald-500 bg-white py-2 text-sm text-emerald-700 hover:bg-emerald-50">Preview PDF</button><button onClick={onNew} className="w-full rounded border border-gray-300 bg-white py-2 text-sm hover:bg-gray-50">
            New Invoice
          </button>
          <p className="text-xs text-gray-400">{cloud.user ? "Signed in: invoices are saved to your account." : "Free, no signup. Invoices, your logo and business details are saved in this browser."}</p>
        </aside>
      </main>

      {/* ---------- History drawer ---------- */}
      {showHistory && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/30" onClick={() => setShowHistory(false)}>
          <div className="h-full w-full max-w-md overflow-y-auto bg-white p-6" onClick={(e) => e.stopPropagation()}>
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-semibold">Invoice History</h2>
              <button onClick={() => setShowHistory(false)} className="text-2xl text-gray-400">×</button>
            </div>
            {history.length === 0 && <p className="text-sm text-gray-500">No saved invoices yet. Download one to save it here.</p>}
            {history.map((h) => (
              <div key={h.id} className="mb-3 rounded border p-3 text-sm">
                <div className="flex justify-between">
                  <b>#{h.number}</b>
                  <span>{money(totals(h).total, h.currency)}</span>
                </div>
                <p className="truncate text-gray-500">{h.billTo.split("\n")[0] || "No client"} · {fmtDate(h.date)}</p>
                <div className="mt-2 flex gap-3">
                  <button className="text-emerald-600" onClick={() => { setInv(h); setShowHistory(false); }}>Open</button>
                  <button className="text-gray-600" onClick={() => downloadPdf(h)}>Download</button>
                  <button className="text-red-500" onClick={() => onDelete(h.id)}>Delete</button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function Row({ label, children }: { label: React.ReactNode; children?: React.ReactNode }) {
  return (
    <div className="flex min-h-9 items-center justify-between gap-3">
      <span className="text-gray-500">{label}</span>
      <span className="text-right">{children}</span>
    </div>
  );
}

function ModeRow(props: { name: string; mode: Mode; value: number; onMode: (m: Mode) => void; onValue: (v: number) => void }) {
  return (
    <Row label={
      <span className="flex items-center gap-2">
        {props.name}
        <select className="rounded border border-gray-300 px-1 py-0.5 text-xs" value={props.mode} onChange={(e) => props.onMode(e.target.value as Mode)}>
          <option value="percent">%</option>
          <option value="flat">Flat</option>
          <option value="off">Off</option>
        </select>
      </span>}>
      {props.mode !== "off" && (
        <input type="number" step="any" min="0" className="w-32 rounded border border-gray-300 px-3 py-2 text-right text-sm"
          value={props.value} onChange={(e) => props.onValue(Number(e.target.value) || 0)} />
      )}
    </Row>
  );
}
