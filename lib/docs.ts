import { Invoice, newInvoice, nextNumber } from "./invoice";
import { dueFrom } from "./terms";
import { Product } from "./products";

export type DocType = "invoice" | "quote";

export const docType = (i: Invoice): DocType => i.docType ?? "invoice";
export const docTitle = (i: Invoice) => (docType(i) === "quote" ? "QUOTATION" : "INVOICE");
export const docName = (i: Invoice) => (docType(i) === "quote" ? "Quotation" : "Invoice");

// Invoices and quotations each get their own numbering
export const nextDocNumber = (list: Invoice[], t: DocType) => nextNumber(list.filter((h) => docType(h) === t));

// Copy a quotation into a brand-new invoice (the quotation stays saved as it was)
export function quoteToInvoice(q: Invoice, history: Invoice[]): Invoice {
  const fresh = newInvoice(nextDocNumber(history, "invoice"), q.currency);
  return {
    ...q,
    id: fresh.id,
    docType: "invoice",
    number: fresh.number,
    date: fresh.date,
    dueDate: dueFrom(fresh.date, q.paymentTerms) ?? "",
    amountPaid: 0,
    updatedAt: Date.now(),
  };
}

// Items you have used before (newest rate wins), for the item picker
export function itemCatalog(history: Invoice[], products: Product[] = []) {
  const seen = new Map<string, { description: string; rate: number }>();
  // Your product list comes first; its price wins when set
  for (const p of products) {
    const k = p.name.trim().toLowerCase();
    if (k) seen.set(k, { description: p.name.trim(), rate: p.price });
  }
  for (const h of history)
    for (const it of h.items) {
      const k = it.description.trim().toLowerCase();
      const cur = seen.get(k);
      if (k && (!cur || !cur.rate)) seen.set(k, { description: cur?.description ?? it.description.trim(), rate: cur?.rate || it.rate });
    }
  return [...seen.values()];
}
