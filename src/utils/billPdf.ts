import { format } from "date-fns";
import type { Bill, BillArea, BillItem, Site } from "@/models";
import { billDue, billFeet, billPoints, extraTotal, labourTotal, lineAmount, romanNumeral, summaryRows } from "./billMath";
import { formatBillMoney as formatMoney, formatDateLong, round2 } from "./formatters";

export interface BillPdfLabels {
  measure1Label: string;
  measure1Unit: string;
  measure2Label: string;
  measure2Unit: string;
}

export const DEFAULT_PDF_LABELS: BillPdfLabels = {
  measure1Label: "Points",
  measure1Unit: "pts",
  measure2Label: "Running ft",
  measure2Unit: "ft",
};

export interface BillBusiness {
  businessName?: string;
  businessPhone?: string;
  businessAddress?: string;
  billNote?: string;
}

export const escapeHtml = (s: string | null | undefined): string =>
  (s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

const lines = (s: string | null | undefined): string => escapeHtml(s).replace(/\r?\n/g, "<br>");

export const PDF_CSS = `
@page{size:A4;margin:16mm 14mm}
*{box-sizing:border-box}
body{font-family:-apple-system,"Segoe UI",Roboto,Helvetica,Arial,sans-serif;color:#1f2937;font-size:12px;line-height:1.5;margin:0}
h1{font-size:24px;margin:0;color:#1D4ED8;letter-spacing:.5px}
h2{font-size:14px;margin:22px 0 8px;color:#111827}
.head{display:flex;justify-content:space-between;align-items:flex-start;padding-bottom:14px;border-bottom:3px solid #1D4ED8}
.biz{font-size:18px;font-weight:700;color:#111827}
.muted{color:#6b7280}.right{text-align:right}
.badge{display:inline-block;background:#DBEAFE;color:#1D4ED8;border-radius:10px;padding:0 8px;font-size:11px;margin-left:6px}
table{width:100%;border-collapse:collapse;table-layout:fixed}
th:first-child{width:36px}th.n{width:16%}
th{font-size:10px;text-transform:uppercase;letter-spacing:.6px;color:#6b7280;text-align:left;padding:6px 8px;border-bottom:1px solid #d1d5db}
td{padding:6px 8px;border-bottom:1px solid #eef0f3;vertical-align:top}
td.n,th.n{text-align:right;white-space:nowrap}
tr,.sec{break-inside:avoid;page-break-inside:avoid}
tr.tot td{font-weight:700;border-top:1px solid #1D4ED8;border-bottom:0;color:#111827}
.amount{margin:24px 0 0 auto;width:60%;break-inside:avoid}
.amount td{border:0;padding:4px 8px}
.amount tr.grand td{font-size:15px;font-weight:700;color:#1D4ED8;border-top:2px solid #1D4ED8;padding-top:8px}
.amount tr.due td{font-weight:700}
.foot{margin-top:28px;border-top:1px solid #e5e7eb;padding-top:10px;text-align:center}
`;

const num = (n: number): string => String(Math.round(n * 100) / 100);

export const buildBillHtml = ({
  bill,
  site,
  areas,
  items,
  business,
  paid,
  labels = DEFAULT_PDF_LABELS,
}: {
  bill: Bill;
  site: Pick<Site, "name" | "clientName" | "clientPhone" | "address">;
  areas: BillArea[];
  items: BillItem[];
  business: BillBusiness;
  paid: number;
  labels?: BillPdfLabels;
}): string => {
  const l1 = escapeHtml(labels.measure1Label);
  const l2 = escapeHtml(labels.measure2Label);
  const u1 = escapeHtml(labels.measure1Unit);
  const u2 = escapeHtml(labels.measure2Unit);
  const points = billPoints(areas, items);
  const feet = billFeet(areas, items);
  // Only print the measure columns the bill actually uses (always keep one).
  const showFt = feet > 0;
  const showPts = points > 0 || !showFt;
  const col = (show: boolean, html: string): string => (show ? html : "");
  const labour = labourTotal(areas, items);
  const isQuote = bill.docType === "quotation";
  const extras = extraTotal(items);
  const total = round2(labour + extras);
  const due = billDue(total, paid);
  const sorted = [...areas].sort((a, b) => a.sortOrder - b.sortOrder);
  // Unfilled template lines (qty 0) stay in the draft but never print.
  const filled = (i: BillItem): boolean => (i.kind === "point" ? i.qty > 0 : i.kind === "foot" ? (i.feet ?? 0) > 0 : false);
  const sections = summaryRows(sorted, items).filter((r) => items.some((i) => i.areaId === r.areaId && filled(i)));

  const areaTables = sections
    .map((r, idx) => {
      let n = 0;
      const rows = items
        .filter((i) => i.areaId === r.areaId && i.kind !== "extra" && filled(i))
        .sort((x, y) => x.sortOrder - y.sortOrder)
        .map((i) => {
          n += 1;
          const pts = i.kind === "point" ? num(i.qty) : "";
          const ft = i.kind === "foot" ? num(i.feet ?? 0) : "";
          return `<tr><td>${n}</td><td>${escapeHtml(i.name)}</td>${col(showPts, `<td class="n">${pts}</td>`)}${col(showFt, `<td class="n">${ft}</td>`)}<td class="n">${i.rate > 0 ? formatMoney(i.rate) : ""}</td><td class="n">${formatMoney(lineAmount(i))}</td></tr>`;
        })
        .join("");
      const rep = r.repeatCount > 1;
      const badge = rep ? `<span class="badge">&times;${r.repeatCount}</span>` : "";
      const ptsCell = rep ? `${num(r.pointsEach)} ${u1} &times; ${r.repeatCount} = ${num(r.pointsTotal)}` : num(r.pointsTotal);
      const eachAmt = round2(r.amountTotal / r.repeatCount);
      const amtCell = rep ? `${formatMoney(eachAmt)} &times; ${r.repeatCount} = ${formatMoney(r.amountTotal)}` : formatMoney(r.amountTotal);
      return `<div class="sec"><h2>${romanNumeral(idx + 1)}. ${escapeHtml(r.name)}${badge}</h2><table><tr><th style="width:36px">Sr</th><th>Item</th>${col(showPts, `<th class="n">${l1}</th>`)}${col(showFt, `<th class="n">${l2}</th>`)}<th class="n">Rate</th><th class="n">Amount</th></tr>${rows}<tr class="tot"><td colspan="2" class="n">Total ${l1.toLowerCase()}</td>${col(showPts, `<td class="n">${ptsCell}</td>`)}${col(showFt, `<td class="n">${num(r.feetTotal)}</td>`)}<td></td><td class="n">${amtCell}</td></tr></table></div>`;
    })
    .join("");

  const extraLines = items.filter((i) => i.kind === "extra").sort((x, y) => x.sortOrder - y.sortOrder);
  const extraSection = extraLines.length
    ? `<div class="sec"><h2>Extra work</h2><table><tr><th style="width:36px">Sr</th><th>Description</th><th>Note</th><th class="n">Amount</th></tr>${extraLines
        .map(
          (i, k) =>
            `<tr><td>${k + 1}</td><td>${escapeHtml(i.name)}</td><td>${escapeHtml(i.noteText)}</td><td class="n">${i.amount > 0 ? formatMoney(i.amount) : ""}</td></tr>`,
        )
        .join("")}</table></div>`
    : "";

  const summary = sections.length
    ? `<div class="sec"><h2>Summary</h2><table><tr><th style="width:36px">Sr</th><th>Section</th>${col(showPts, `<th class="n">Total ${l1.toLowerCase()}</th>`)}${col(showFt, `<th class="n">${l2}</th>`)}<th class="n">Amount</th></tr>${sections
        .map(
          (r, k) =>
            `<tr><td>${k + 1}</td><td>${romanNumeral(k + 1)} &mdash; ${escapeHtml(r.name)}${r.repeatCount > 1 ? ` (${num(r.pointsEach)} ${u1} &times; ${r.repeatCount})` : ""}</td>${col(showPts, `<td class="n">${num(r.pointsTotal)}</td>`)}${col(showFt, `<td class="n">${num(r.feetTotal)}</td>`)}<td class="n">${formatMoney(r.amountTotal)}</td></tr>`,
        )
        .join("")}<tr class="tot"><td colspan="2" class="n">Grand total</td>${col(showPts, `<td class="n">${num(points)}</td>`)}${col(showFt, `<td class="n">${num(feet)} ${u2}</td>`)}<td class="n">${formatMoney(labour)}</td></tr></table></div>`
    : "";

  const amount = `<table class="amount">
<tr><td>Labour total</td><td class="n">${formatMoney(labour)}</td></tr>
${extras > 0 ? `<tr><td>Extra work</td><td class="n">${formatMoney(extras)}</td></tr>` : ""}
<tr class="grand"><td>Total</td><td class="n">${formatMoney(total)}</td></tr>
${isQuote || paid <= 0 ? "" : `<tr><td>Paid</td><td class="n">${formatMoney(paid)}</td></tr>
<tr class="due"><td>Balance due</td><td class="n">${formatMoney(due)}</td></tr>`}</table>`;

  // markSent stamps sentAt and updatedAt together; any later edit moves updatedAt, so the client can tell copies apart.
  const updated = bill.sentAt && bill.updatedAt !== bill.sentAt
    ? `<div class="muted">Updated ${escapeHtml(format(new Date(bill.updatedAt), "d MMM yyyy, h:mm a"))}</div>`
    : "";
  const biz = business;
  const notes = bill.notes?.trim() ? `<div class="sec"><h2>Notes</h2><div>${lines(bill.notes)}</div></div>` : "";
  const note = biz.billNote?.trim() ? `<div class="foot muted">${lines(biz.billNote)}</div>` : "";
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><style>${PDF_CSS}</style></head><body>
<div class="head"><div><div class="biz">${escapeHtml(biz.businessName) || "&nbsp;"}</div>${biz.businessPhone ? `<div>${escapeHtml(biz.businessPhone)}</div>` : ""}${biz.businessAddress ? `<div class="muted">${lines(biz.businessAddress)}</div>` : ""}</div>
<div class="right"><h1>${isQuote ? "QUOTATION" : "BILL"}</h1><div><b>${escapeHtml(bill.billNumber)}</b></div><div class="muted">${escapeHtml(formatDateLong(bill.billDate))}</div>${updated}${bill.title ? `<div>${escapeHtml(bill.title)}</div>` : ""}</div></div>
<div class="sec"><h2>${isQuote ? "Quotation for" : "Bill to"}</h2><div><b>${escapeHtml(site.clientName)}</b></div>${site.clientPhone ? `<div>${escapeHtml(site.clientPhone)}</div>` : ""}<div>Site: ${escapeHtml(site.name)}</div>${site.address ? `<div class="muted">${lines(site.address)}</div>` : ""}</div>
${areaTables}${extraSection}${summary}${amount}
${notes}${note}
</body></html>`;
};
