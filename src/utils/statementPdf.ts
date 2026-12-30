import { escapeHtml, PDF_CSS } from "./billPdf";

const md = (s: string): string =>
  escapeHtml(s)
    .replace(/\*(.+?)\*/g, "<strong>$1</strong>")
    .replace(/^_(.+)_$/, "<em>$1</em>");

// Turns a WhatsApp statement (the text the builders in whatsapp.ts produce) into a printable page:
// "a | b" lines become table rows, ——— becomes a rule, the rest are paragraphs. One path for every statement.
export const buildStatementHtml = (text: string): string => {
  const out: string[] = [];
  let rows: string[] = [];
  const flush = (): void => {
    if (rows.length) out.push(`<table>${rows.join("")}</table>`);
    rows = [];
  };
  for (const line of text.split("\n")) {
    const t = line.trim();
    if (!t) flush();
    else if (/^—+$/.test(t)) {
      flush();
      out.push("<hr>");
    } else if (!t.startsWith("*") && t.includes(" | ")) {
      rows.push(`<tr>${t.split(" | ").map((c) => `<td>${md(c)}</td>`).join("")}</tr>`);
    } else {
      flush();
      out.push(`<p>${md(t)}</p>`);
    }
  }
  flush();
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><style>${PDF_CSS}p{margin:4px 0}hr{border:0;border-top:1px solid #d1d5db;margin:10px 0}</style></head><body>${out.join("")}</body></html>`;
};
