import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import { Invoice, fmtDate, money, totals } from "./invoice";

export function downloadPdf(inv: Invoice, preview = false) {
  const doc = new jsPDF({ unit: "pt", format: "letter" });
  const W = doc.internal.pageSize.getWidth();
  const H = doc.internal.pageSize.getHeight();
  const M = 40;
  const R = W - M;
  const m = (v: number) => money(v, inv.currency, true);
  const t = totals(inv);
  const isQuote = inv.docType === "quote";
  let y = M;

  // Logo
  if (inv.logo) {
    try {
      const p = doc.getImageProperties(inv.logo);
      let h = 60, w = (p.width * h) / p.height;
      if (w > 180) { w = 180; h = (p.height * w) / p.width; }
      doc.addImage(inv.logo, M, y, w, h);
    } catch { /* skip bad image */ }
  }

  // Title
  doc.setFont("helvetica", "bold").setFontSize(28).setTextColor(17, 24, 39);
  doc.text(isQuote ? "QUOTATION" : "INVOICE", R, y + 26, { align: "right" });
  doc.setFont("helvetica", "normal").setFontSize(12).setTextColor(107, 114, 128);
  doc.text(`# ${inv.number}`, R, y + 46, { align: "right" });
  y += 90;

  // From (left) + meta (right)
  doc.setFontSize(10).setTextColor(17, 24, 39);
  const fromLines = doc.splitTextToSize(inv.from, 250);
  doc.setFont("helvetica", "bold").text(fromLines.slice(0, 1), M, y);
  doc.setFont("helvetica", "normal").text(fromLines.slice(1), M, y + 13); if (inv.taxId) doc.text(`Tax ID: ${inv.taxId}`, M, y + 13 + (fromLines.length - 1) * 11.5);

  const meta: [string, string][] = (
    [["Date:", fmtDate(inv.date)], ["Payment Terms:", inv.paymentTerms], [isQuote ? "Valid Until:" : "Due Date:", fmtDate(inv.dueDate)], ["PO Number:", inv.poNumber]] as [string, string][]
  ).filter(([, v]) => v);
  let my = y;
  for (const [k, v] of meta) {
    doc.setTextColor(107, 114, 128).text(k, R - 120, my, { align: "right" });
    doc.setTextColor(17, 24, 39).text(v, R, my, { align: "right" });
    my += 16;
  }
  doc.setFillColor(243, 244, 246).rect(R - 240, my - 4, 240, 24, "F");
  doc.setFont("helvetica", "bold").setFontSize(11);
  doc.text(isQuote ? "Total:" : "Balance Due:", R - 120, my + 12, { align: "right" });
  doc.text(m(isQuote ? t.total : t.balance), R - 6, my + 12, { align: "right" });
  doc.setFont("helvetica", "normal").setFontSize(10);

  y = Math.max(y + (fromLines.length + (inv.taxId ? 1 : 0)) * 13 + 24, my + 44);

  // Bill To / Ship To
  const block = (label: string, text: string, x: number) => {
    if (!text) return 0;
    doc.setTextColor(107, 114, 128).text(label, x, y);
    const lines = doc.splitTextToSize(text, 200);
    doc.setTextColor(17, 24, 39).text(lines, x, y + 14);
    return lines.length * 13 + 14;
  };
  const used = Math.max(block("Bill To:", inv.billTo, M), block("Ship To:", inv.shipTo, M + 220));
  y += used ? used + 16 : 0;

  // Line items
  autoTable(doc, {
    startY: y,
    margin: { left: M, right: M },
    head: [["Item", "Quantity", "Rate", "Amount"]],
    body: inv.items
      .filter((i) => i.description || i.rate)
      .map((i) => [i.description, String(i.quantity), m(i.rate), m(i.quantity * i.rate)]),
    theme: "plain",
    styles: { fontSize: 10, cellPadding: 6, textColor: [17, 24, 39] },
    headStyles: { fillColor: (inv.accent ?? "#1f2937").match(/\w\w/g)!.map((h) => parseInt(h, 16)) as [number, number, number], textColor: 255, fontStyle: "bold" },
    columnStyles: { 1: { cellWidth: 70 }, 2: { cellWidth: 95 }, 3: { cellWidth: 105 } },
    didParseCell: (d) => { if (d.column.index > 0) d.cell.styles.halign = "right"; },
  });
  y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 20;

  // Totals
  const rows: [string, string, boolean?][] = [["Subtotal:", m(t.subtotal)]];
  if (inv.discountMode !== "off") rows.push([`Discount${inv.discountMode === "percent" ? ` (${inv.discount}%)` : ""}:`, `-${m(t.discount)}`]);
  if (inv.taxMode !== "off") rows.push([`Tax${inv.taxMode === "percent" ? ` (${inv.tax}%)` : ""}:`, m(t.tax)]);
  if (inv.shippingOn) rows.push(["Shipping:", m(t.shipping)]);
  rows.push(["Total:", m(t.total), true]);
  if (inv.amountPaid && !isQuote) rows.push(["Amount Paid:", m(inv.amountPaid)]);
  if (!isQuote) rows.push(["Balance Due:", m(t.balance), true]);

  if (y + rows.length * 18 > H - M) { doc.addPage(); y = M; }
  for (const [k, v, bold] of rows) {
    doc.setFont("helvetica", bold ? "bold" : "normal");
    doc.setTextColor(107, 114, 128).text(k, R - 120, y, { align: "right" });
    doc.setTextColor(17, 24, 39).text(v, R, y, { align: "right" });
    y += 18;
  }
  doc.setFont("helvetica", "normal");
  y += 10;

  // Notes / Terms
  for (const [label, text] of [["Notes:", inv.notes], ["Terms:", inv.terms]]) {
    if (!text) continue;
    const lines = doc.splitTextToSize(text, W - 2 * M);
    if (y + lines.length * 13 + 20 > H - M) { doc.addPage(); y = M; }
    doc.setTextColor(107, 114, 128).text(label, M, y);
    doc.setTextColor(17, 24, 39).text(lines, M, y + 14);
    y += lines.length * 13 + 30;
  }

  if (preview) return String(doc.output("bloburl")); doc.save(`${isQuote ? "Quotation" : "Invoice"}-${inv.number || "draft"}.pdf`);
}
