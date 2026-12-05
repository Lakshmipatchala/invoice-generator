import { Invoice } from "./invoice";
import { dueFrom } from "./terms";

const KEY = "invoice-profile";
type Profile = Pick<Invoice, "logo" | "from" | "terms" | "paymentTerms" | "taxId" | "accent">;

// Remember your business details (called on every download)
export function saveProfile(inv: Invoice) {
  const p: Profile = { logo: inv.logo, from: inv.from, terms: inv.terms, paymentTerms: inv.paymentTerms, taxId: inv.taxId, accent: inv.accent };
  try {
    localStorage.setItem(KEY, JSON.stringify(p));
  } catch {
    /* storage full - ignore */
  }
}

// Pre-fill a new invoice with your saved business details
export function withProfile(inv: Invoice): Invoice {
  try {
    const p = JSON.parse(localStorage.getItem(KEY) || "null") as Profile | null;
    if (!p) return inv;
    const merged = { ...inv, ...p };
    merged.dueDate = dueFrom(merged.date, merged.paymentTerms) ?? "";
    return merged;
  } catch {
    return inv;
  }
}
