"use client";

import { Invoice } from "@/lib/invoice";
import { PAYMENT_TERMS, dueFrom } from "@/lib/terms";

type Field = "date" | "paymentTerms" | "dueDate" | "poNumber";
const cls = "w-full rounded border border-gray-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none";

export default function MetaField({ field, type, inv, onChange }: {
  field: Field; type: string; inv: Invoice; onChange: (inv: Invoice) => void;
}) {
  if (field === "paymentTerms") {
    const custom = inv.paymentTerms && !PAYMENT_TERMS.includes(inv.paymentTerms);
    return (
      <select className={cls} value={inv.paymentTerms}
        onChange={(e) => {
          const t = e.target.value;
          onChange({ ...inv, paymentTerms: t, dueDate: dueFrom(inv.date, t) ?? inv.dueDate });
        }}>
        <option value="">Select terms…</option>
        {custom && <option value={inv.paymentTerms}>{inv.paymentTerms}</option>}
        {PAYMENT_TERMS.map((t) => <option key={t}>{t}</option>)}
      </select>
    );
  }
  return (
    <input type={type} className={cls} value={inv[field]}
      onChange={(e) => {
        const v = e.target.value;
        if (field === "date") onChange({ ...inv, date: v, dueDate: dueFrom(v, inv.paymentTerms) ?? inv.dueDate });
        else onChange({ ...inv, [field]: v });
      }} />
  );
}
