export type Mode = "percent" | "flat" | "off";

export interface LineItem {
  id: string;
  description: string;
  quantity: number;
  rate: number;
}

export interface Invoice {
  id: string;
  logo: string | null;
  from: string;
  billTo: string;
  shipTo: string;
  number: string;
  date: string;
  paymentTerms: string;
  dueDate: string;
  poNumber: string; taxId?: string; accent?: string; docType?: "invoice" | "quote";
  items: LineItem[];
  notes: string;
  terms: string;
  currency: string;
  taxMode: Mode;
  tax: number;
  discountMode: Mode;
  discount: number;
  shippingOn: boolean;
  shipping: number;
  amountPaid: number;
  updatedAt: number;
}

export const CURRENCIES = ["USD", "EUR", "GBP", "INR", "CAD", "AUD", "JPY", "CNY", "AED", "SGD", "CHF", "MXN"];

export const uid = () => Math.random().toString(36).slice(2, 10);

const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

export function newItem(): LineItem {
  return { id: uid(), description: "", quantity: 1, rate: 0 };
}

export function newInvoice(num = 1, currency = "USD"): Invoice {
  return {
    id: uid(), logo: null, from: "", billTo: "", shipTo: "",
    number: String(num), date: today(), paymentTerms: "", dueDate: "", poNumber: "",
    items: [newItem()], notes: "", terms: "", currency,
    taxMode: "percent", tax: 0, discountMode: "off", discount: 0,
    shippingOn: false, shipping: 0, amountPaid: 0, updatedAt: Date.now(),
  };
}

export function totals(inv: Invoice) {
  const subtotal = inv.items.reduce((s, i) => s + i.quantity * i.rate, 0);
  const discount =
    inv.discountMode === "percent" ? (subtotal * inv.discount) / 100 : inv.discountMode === "flat" ? inv.discount : 0;
  const taxable = subtotal - discount;
  const tax = inv.taxMode === "percent" ? (taxable * inv.tax) / 100 : inv.taxMode === "flat" ? inv.tax : 0;
  const shipping = inv.shippingOn ? inv.shipping : 0;
  const total = taxable + tax + shipping;
  return { subtotal, discount, tax, shipping, total, balance: total - inv.amountPaid };
}

// pdfSafe: PDF built-in fonts can't draw symbols like ₹, so fall back to the code (INR 1,000.00)
export function money(value: number, currency: string, pdfSafe = false) {
  const fmt = (display: "symbol" | "code") =>
    new Intl.NumberFormat("en-US", { style: "currency", currency, currencyDisplay: display }).format(value || 0);
  const s = fmt("symbol");
  return pdfSafe && /[^\x00-\xFF€]/.test(s) ? fmt("code") : s;
}

export function fmtDate(iso: string) {
  if (!iso) return "";
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

// ---- History (saved in the browser) ----
const HISTORY_KEY = "invoice-history";

export function loadHistory(): Invoice[] {
  try {
    return JSON.parse(localStorage.getItem(HISTORY_KEY) || "[]");
  } catch {
    return [];
  }
}

export function saveHistory(list: Invoice[]) {
  localStorage.setItem(HISTORY_KEY, JSON.stringify(list));
}

export function nextNumber(list: Invoice[]) {
  const nums = list.map((i) => parseInt(i.number, 10)).filter((n) => !isNaN(n));
  return nums.length ? Math.max(...nums) + 1 : 1;
}
