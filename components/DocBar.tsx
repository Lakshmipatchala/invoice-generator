"use client";

import { Invoice } from "@/lib/invoice";
import { DocType, docName, docType } from "@/lib/docs";

export default function DocBar({ inv, saved, onType, onSave, onConvert }: {
  inv: Invoice; saved: boolean; onType: (t: DocType) => void; onSave: () => void; onConvert: () => void;
}) {
  const t = docType(inv);
  const tab = (v: DocType, text: string) => (
    <button onClick={() => v !== t && onType(v)} disabled={saved && v !== t}
      title={saved && v !== t ? "Saved documents keep their type. Start a new one instead." : ""}
      className={`flex-1 rounded py-1.5 text-sm font-medium ${t === v ? "bg-white text-gray-900 shadow" : "text-gray-500 hover:text-gray-800 disabled:opacity-40"}`}>
      {text}
    </button>
  );

  return (
    <div className="space-y-3">
      <div className="flex gap-1 rounded-lg bg-gray-200 p-1">
        {tab("invoice", "Invoice")}
        {tab("quote", "Quotation")}
      </div>
      <p className="text-xs text-gray-500">
        {saved ? <>Editing saved {docName(inv).toLowerCase()} <b>#{inv.number}</b></> : <>New {docName(inv).toLowerCase()}, not saved yet</>}
      </p>
      <button onClick={onSave} className="w-full rounded border border-gray-800 bg-gray-800 py-2 text-sm font-semibold text-white hover:bg-gray-900">
        {saved ? "Save Changes" : `Save ${docName(inv)}`}
      </button>
      {saved && t === "quote" && (
        <button onClick={onConvert} className="w-full rounded border border-amber-500 bg-amber-50 py-2 text-sm font-medium text-amber-700 hover:bg-amber-100">
          Convert to Invoice →
        </button>
      )}
    </div>
  );
}
