export const PAYMENT_TERMS = ["Due on receipt", "Net 7", "Net 15", "Net 30", "Net 45", "Net 60"];

// Returns the due date (YYYY-MM-DD) for a date + terms, or null if terms aren't a known Net N
export function dueFrom(date: string, terms: string): string | null {
  if (!date) return null;
  const n = terms === "Due on receipt" ? 0 : /^Net \d+$/.test(terms) ? Number(terms.slice(4)) : null;
  if (n === null) return null;
  const [y, m, d] = date.split("-").map(Number);
  const dt = new Date(y, m - 1, d + n);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}-${String(dt.getDate()).padStart(2, "0")}`;
}
