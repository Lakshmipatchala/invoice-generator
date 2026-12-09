"use client";

import { useState } from "react";
import { DEFAULT_PRODUCTS, Product } from "@/lib/products";

const cls = "rounded border border-gray-300 px-2 py-1.5 text-sm focus:border-emerald-500 focus:outline-none";

export default function ProductsManager({ products, onSave, onClose }: {
  products: Product[]; onSave: (list: Product[]) => void; onClose: () => void;
}) {
  const [rows, setRows] = useState<Product[]>(products.map((p) => ({ ...p })));
  const update = (i: number, patch: Partial<Product>) => setRows(rows.map((r, j) => (j === i ? { ...r, ...patch } : r)));

  const save = () => {
    onSave(rows.map((r) => ({ name: r.name.trim(), price: r.price || 0 })).filter((r) => r.name));
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4" onClick={onClose}>
      <div className="flex max-h-[85vh] w-full max-w-xl flex-col rounded-lg bg-white shadow-xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between border-b px-6 py-4">
          <div>
            <h2 className="text-lg font-semibold">My Items</h2>
            <p className="text-xs text-gray-500">These appear in the item dropdown. Set a price once and it fills in automatically.</p>
          </div>
          <button onClick={onClose} className="text-2xl text-gray-400">×</button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-4">
          <div className="mb-2 grid grid-cols-[1fr_110px_28px] gap-2 text-xs font-medium text-gray-500">
            <span>Item name</span><span className="text-right">Price</span><span />
          </div>
          {rows.map((r, i) => (
            <div key={i} className="mb-2 grid grid-cols-[1fr_110px_28px] items-center gap-2">
              <input className={cls} value={r.name} placeholder="Item name" onChange={(e) => update(i, { name: e.target.value })} />
              <input className={`${cls} text-right`} type="number" step="any" min="0" placeholder="0.00"
                value={r.price || ""} onChange={(e) => update(i, { price: Number(e.target.value) || 0 })} />
              <button title="Remove" className="text-gray-400 hover:text-red-500" onClick={() => setRows(rows.filter((_, j) => j !== i))}>×</button>
            </div>
          ))}
          <button onClick={() => setRows([...rows, { name: "", price: 0 }])}
            className="mt-2 rounded border border-emerald-500 px-3 py-1.5 text-sm text-emerald-600 hover:bg-emerald-50">
            + Add Item
          </button>
        </div>

        <div className="flex items-center justify-between border-t px-6 py-4">
          <button className="text-xs text-gray-400 hover:text-gray-600"
            onClick={() => { if (confirm("Reset to the original 10 items? Your prices will be cleared.")) setRows(DEFAULT_PRODUCTS.map((p) => ({ ...p }))); }}>
            Reset to default list
          </button>
          <div className="flex gap-2">
            <button onClick={onClose} className="rounded border border-gray-300 px-4 py-2 text-sm hover:bg-gray-50">Cancel</button>
            <button onClick={save} className="rounded bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700">Save Items</button>
          </div>
        </div>
      </div>
    </div>
  );
}
