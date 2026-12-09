"use client";

import { useState } from "react";
import { Invoice, fmtDate, money, totals } from "@/lib/invoice";
import { DocType, docName, docType } from "@/lib/docs";

export default function HistoryDrawer({ history, currentId, onClose, onEdit, onDownload, onDelete }: {
  history: Invoice[]; currentId: string; onClose: () => void;
  onEdit: (h: Invoice) => void; onDownload: (h: Invoice) => void; onDelete: (id: string) => void;
}) {
  const [filter, setFilter] = useState<"all" | DocType>("all");
  const [q, setQ] = useState("");
  const count = (t: DocType) => history.filter((h) => docType(h) === t).length;
  const list = history.filter((h) =>
    (filter === "all" || docType(h) === filter) &&
    (!q || `${h.number} ${h.billTo} ${h.items.map((i) => i.description).join(" ")}`.toLowerCase().includes(q.toLowerCase())));

  const tab = (v: "all" | DocType, text: string) => (
    <button onClick={() => setFilter(v)}
      className={`rounded-full px-3 py-1 text-xs ${filter === v ? "bg-gray-800 text-white" : "bg-gray-100 text-gray-600 hover:bg-gray-200"}`}>
      {text}
    </button>
  );

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/30" onClick={onClose}>
      <div className="h-full w-full max-w-md overflow-y-auto bg-white p-6" onClick={(e) => e.stopPropagation()}>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold">Saved Documents</h2>
          <button onClick={onClose} className="text-2xl text-gray-400">×</button>
        </div>
        <div className="mb-3 flex gap-2">
          {tab("all", `All (${history.length})`)}
          {tab("invoice", `Invoices (${count("invoice")})`)}
          {tab("quote", `Quotations (${count("quote")})`)}
        </div>
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by number, client or item…"
          className="mb-4 w-full rounded border border-gray-300 px-3 py-2 text-sm" />
        {list.length === 0 && <p className="text-sm text-gray-500">Nothing here yet. Use Save or Download to store a document.</p>}
        {list.map((h) => {
          const quote = docType(h) === "quote";
          return (
            <div key={h.id} className={`mb-3 rounded border p-3 text-sm ${h.id === currentId ? "border-emerald-500 bg-emerald-50" : ""}`}>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2">
                  <span className={`rounded px-1.5 py-0.5 text-[10px] font-bold uppercase ${quote ? "bg-amber-100 text-amber-700" : "bg-emerald-100 text-emerald-700"}`}>
                    {docName(h)}
                  </span>
                  <b>#{h.number}</b>
                </span>
                <span>{money(totals(h).total, h.currency)}</span>
              </div>
              <p className="mt-1 truncate text-gray-500">{h.billTo.split("\n")[0] || "No client"} · {fmtDate(h.date)}</p>
              <div className="mt-2 flex gap-4">
                <button className="font-medium text-emerald-600" onClick={() => onEdit(h)}>Edit</button>
                <button className="text-gray-600" onClick={() => onDownload(h)}>Download</button>
                <button className="text-red-500" onClick={() => { if (confirm(`Delete ${docName(h).toLowerCase()} #${h.number}?`)) onDelete(h.id); }}>Delete</button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
