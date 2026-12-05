"use client";

import { Invoice } from "@/lib/invoice";

type Client = { billTo: string; shipTo: string };

export default function ClientPicker({ history, onPick }: {
  history: Invoice[]; onPick: (c: Client) => void;
}) {
  // Unique clients from history (newest first)
  const seen = new Set<string>();
  const clients: Client[] = [];
  for (const h of history) {
    const key = h.billTo.trim().toLowerCase();
    if (key && !seen.has(key)) {
      seen.add(key);
      clients.push({ billTo: h.billTo, shipTo: h.shipTo });
    }
  }

  return (
    <div className="flex h-6 items-center justify-between gap-2">
      <p className="text-xs font-medium text-gray-500">Bill To</p>
      {clients.length > 0 && (
        <select className="max-w-[65%] rounded border border-gray-300 px-1 text-xs text-gray-600" value=""
          onChange={(e) => { const c = clients[Number(e.target.value)]; if (c) onPick(c); }}>
          <option value="">Saved clients…</option>
          {clients.map((c, i) => <option key={i} value={i}>{c.billTo.split("\n")[0]}</option>)}
        </select>
      )}
    </div>
  );
}
