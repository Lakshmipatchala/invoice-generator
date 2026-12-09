"use client";

import { useEffect, useState } from "react";
import {
  CURRENCIES, Invoice, LineItem, Mode, loadHistory, money, newInvoice, newItem,
  nextNumber, saveHistory, totals,
} from "@/lib/invoice";
import { downloadPdf } from "@/lib/pdf"; import { saveProfile, withProfile } from "@/lib/profile"; import MetaField from "@/components/MetaField"; import ClientPicker from "@/components/ClientPicker"; import AccentPicker from "@/components/AccentPicker"; import AuthButton from "@/components/AuthButton"; import { useCloudSync } from "@/lib/useCloudSync";
import DocBar from "@/components/DocBar";
import HistoryDrawer from "@/components/HistoryDrawer";
import ProductsManager from "@/components/ProductsManager";
import { Product, loadProducts, saveProducts } from "@/lib/products";
import { DocType, docName, docTitle, docType, itemCatalog, nextDocNumber, quoteToInvoice } from "@/lib/docs";

const DRAFT_KEY = "invoice-draft";
const input = "w-full rounded border border-gray-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none";
const label = "text-xs font-medium text-gray-500";

export default function Home() {
  const [inv, setInv] = useState<Invoice | null>(null);
  const [history, setHistory] = useState<Invoice[]>([]);
  const [showHistory, setShowHistory] = useState(false); const cloud = useCloudSync(setHistory);
  const [toast, setToast] = useState("");
  const [products, setProducts] = useState<Product[]>([]);
  const [showItems, setShowItems] = useState(false);
  const flash = (m: string) => { setToast(m); setTimeout(() => setToast(""), 2500); };

  // Load saved draft + history once in the browser
  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    const h = loadHistory();
    setHistory(h);
    setProducts(loadProducts());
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
  const catalog = itemCatalog(history, products);
  const isSaved = history.some((h) => h.id === inv.id);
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

  const onDownload = () => { downloadPdf(inv); saveDoc(); };

  const saveDoc = () => {
    saveProfile(inv);
    const saved = { ...inv, updatedAt: Date.now() };
    const list = [saved, ...history.filter((h) => h.id !== inv.id)]; cloud.push(saved); setInv(saved); flash(`${docName(inv)} #${inv.number} saved`);
    setHistory(list);
    saveHistory(list);
  };

  const newDoc = (type: DocType) => setInv({ ...withProfile(newInvoice(nextDocNumber(history, type), inv.currency)), docType: type });
  const onNew = () => newDoc(docType(inv));
  const switchType = (type: DocType) => setInv({ ...inv, docType: type, number: String(nextDocNumber(history, type)) });
  const convertToInvoice = () => { setInv(quoteToInvoice(inv, history)); flash("Copied into a new invoice. Save it to keep it."); };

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
          <datalist id="item-catalog">{catalog.map((k) => <option key={k.description} value={k.description} label={k.rate ? money(k.rate, inv.currency) : undefined} />)}</datalist>
          <nav className="flex gap-4 text-sm text-gray-600">
            <AuthButton user={cloud.user} /><button onClick={() => newDoc("invoice")} className="hover:text-gray-900">New Invoice</button>
            <button onClick={() => newDoc("quote")} className="hover:text-gray-900">New Quotation</button>
            <button onClick={() => setShowHistory(true)} className="hover:text-gray-900">
              Saved ({history.length})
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
              <h1 className="text-4xl font-light tracking-wide">{docTitle(inv)}</h1>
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
                [docType(inv) === "quote" ? "Valid Until" : "Due Date", "dueDate", "date"],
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
                <input className={input} list="item-catalog" placeholder="Type or pick a saved item..." value={it.description} onChange={(e) => { const v = e.target.value; const hit = catalog.find((k) => k.description.toLowerCase() === v.trim().toLowerCase()); setItem(it.id, hit && it.description !== v ? { description: hit.description, rate: hit.rate || it.rate } : { description: v }); }} />
                <input type="number" step="any" min="0" className={`${input} text-right`} value={it.quantity} onChange={(e) => setItem(it.id, { quantity: Number(e.target.value) || 0 })} />
                <input type="number" step="any" min="0" className={`${input} text-right`} value={it.rate} onChange={(e) => setItem(it.id, { rate: Number(e.target.value) || 0 })} />
                <span className="text-right text-sm">{c(it.quantity * it.rate)}</span>
                <button title="Remove" onClick={() => set("items", inv.items.filter((i) => i.id !== it.id))} className="text-gray-400 hover:text-red-500" disabled={inv.items.length === 1}>×</button>
              </div>
            ))}
            <button onClick={() => set("items", [...inv.items, newItem()])} className="mt-3 rounded border border-emerald-500 px-3 py-1.5 text-sm text-emerald-600 hover:bg-emerald-50">
              + Line Item
            </button>
            <button onClick={() => setShowItems(true)} className="ml-2 mt-3 rounded border border-gray-300 px-3 py-1.5 text-sm text-gray-600 hover:bg-gray-50">
              ☰ Manage Items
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
              {docType(inv) === "invoice" && <><Row label="Amount Paid">
                <input type="number" step="any" min="0" className={`${input} w-32 text-right`} value={inv.amountPaid} onChange={(e) => set("amountPaid", Number(e.target.value) || 0)} />
              </Row>
              <Row label={<b>Balance Due</b>}><b className="text-lg">{c(t.balance)}</b></Row></>}
            </div>
          </div>
        </section>

        {/* ---------- Sidebar ---------- */}
        <aside className="space-y-4">
          <DocBar inv={inv} saved={isSaved} onType={switchType} onSave={saveDoc} onConvert={convertToInvoice} />
          <button onClick={onDownload} className="w-full rounded bg-emerald-600 py-3 font-semibold text-white hover:bg-emerald-700">
            ⬇ Download {docName(inv)}
          </button>
          <div>
            <p className={label}>Currency</p>
            <select className={input} value={inv.currency} onChange={(e) => set("currency", e.target.value)}>
              {CURRENCIES.map((cur) => <option key={cur}>{cur}</option>)}
            </select>
          </div>
          <AccentPicker value={inv.accent} onChange={(c) => set("accent", c)} /><button onClick={() => { const u = downloadPdf(inv, true); if (u) window.open(u, "_blank"); }} className="w-full rounded border border-emerald-500 bg-white py-2 text-sm text-emerald-700 hover:bg-emerald-50">Preview PDF</button><button onClick={onNew} className="w-full rounded border border-gray-300 bg-white py-2 text-sm hover:bg-gray-50">
            New {docName(inv)}
          </button>
          <p className="text-xs text-gray-400">{cloud.user ? "Signed in: invoices and quotations are saved to your account." : "Free, no signup. Invoices, quotations, your logo and business details are saved in this browser."}</p>
        </aside>
      </main>

      {/* ---------- History drawer ---------- */}
      {showHistory && (
        <HistoryDrawer history={history} currentId={inv.id} onClose={() => setShowHistory(false)}
          onEdit={(h) => { setInv(h); setShowHistory(false); }} onDownload={(h) => downloadPdf(h)} onDelete={onDelete} />
      )}
      {showItems && (
        <ProductsManager products={products} onClose={() => setShowItems(false)}
          onSave={(list) => { setProducts(list); saveProducts(list); flash("Items saved"); }} />
      )}
      {toast && <div className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-full bg-gray-900 px-5 py-2.5 text-sm text-white shadow-lg">✓ {toast}</div>}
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
