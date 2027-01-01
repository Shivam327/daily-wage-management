import { round2 } from "./formatters";
import { normaliseBillName } from "@/constants/billCatalog";
import type { Bill, BillArea, BillItem, BillTemplateItem } from "@/models/bill";

export type BillDisplayStatus = "draft" | "sent" | "part_paid" | "paid";

export const itemAmount = (qty: number, rate: number): number => round2(qty * rate);

export const areaSubtotal = (items: Pick<BillItem, "areaId" | "amount">[], areaId: string): number =>
  round2(items.filter((i) => i.areaId === areaId).reduce((s, i) => s + i.amount, 0));

type KindItem = Pick<BillItem, "areaId" | "kind" | "qty" | "feet" | "amount" | "rate">;
type AreaLite = Pick<BillArea, "id" | "repeatCount">;
const rep = (n: number | null | undefined): number => (n && n > 0 ? n : 1);

export const areaPointsEach = (items: KindItem[], areaId: string): number =>
  items.filter((i) => i.areaId === areaId && i.kind === "point").reduce((s, i) => s + (i.qty || 0), 0);
export const areaFeetEach = (items: KindItem[], areaId: string): number =>
  items.filter((i) => i.areaId === areaId && i.kind === "foot").reduce((s, i) => s + (i.feet || 0), 0);

export const areaPoints = (items: KindItem[], areaId: string, repeatCount: number): number =>
  round2(areaPointsEach(items, areaId) * rep(repeatCount));
export const areaFeet = (items: KindItem[], areaId: string, repeatCount: number): number =>
  round2(areaFeetEach(items, areaId) * rep(repeatCount));

export const billPoints = (areas: AreaLite[], items: KindItem[]): number =>
  round2(areas.reduce((s, a) => s + areaPoints(items, a.id, a.repeatCount), 0));
export const billFeet = (areas: AreaLite[], items: KindItem[]): number =>
  round2(areas.reduce((s, a) => s + areaFeet(items, a.id, a.repeatCount), 0));

export const extraTotal = (items: Pick<BillItem, "kind" | "amount">[]): number =>
  round2(items.filter((i) => i.kind === "extra").reduce((s, i) => s + (i.amount || 0), 0));

// Point lines: qty x rate. Foot lines: feet x rate. Extras are priced by their fixed amount (extraTotal).
export const lineAmount = (i: Pick<BillItem, "kind" | "qty" | "feet" | "rate">): number =>
  i.kind === "point" ? round2((i.qty || 0) * (i.rate || 0)) : i.kind === "foot" ? round2((i.feet || 0) * (i.rate || 0)) : 0;

export const areaAmountEach = (items: KindItem[], areaId: string): number =>
  round2(items.filter((i) => i.areaId === areaId).reduce((s, i) => s + lineAmount(i), 0));
export const areaAmount = (items: KindItem[], areaId: string, repeatCount: number): number =>
  round2(areaAmountEach(items, areaId) * rep(repeatCount));

// Labour = all point/foot lines x area repeat; extras are separate.
export const labourTotal = (areas: AreaLite[], items: KindItem[]): number =>
  round2(areas.reduce((s, a) => s + areaAmount(items, a.id, a.repeatCount), 0));

export const billTotal = (areas: AreaLite[], items: KindItem[]): number =>
  round2(labourTotal(areas, items) + extraTotal(items));

export interface SummaryRow {
  areaId: string;
  name: string;
  repeatCount: number;
  pointsEach: number;
  pointsTotal: number;
  feetTotal: number;
  amountTotal: number;
}

export const summaryRows = (areas: BillArea[], items: KindItem[]): SummaryRow[] =>
  [...areas]
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map((a) => ({
      areaId: a.id,
      name: a.name,
      repeatCount: rep(a.repeatCount),
      pointsEach: round2(areaPointsEach(items, a.id)),
      pointsTotal: areaPoints(items, a.id, a.repeatCount),
      feetTotal: areaFeet(items, a.id, a.repeatCount),
      amountTotal: areaAmount(items, a.id, a.repeatCount),
    }));

export const romanNumeral = (n: number): string => {
  const map: [number, string][] = [[1000, "M"], [900, "CM"], [500, "D"], [400, "CD"], [100, "C"], [90, "XC"], [50, "L"], [40, "XL"], [10, "X"], [9, "IX"], [5, "V"], [4, "IV"], [1, "I"]];
  let out = "";
  let left = Math.max(0, Math.floor(n));
  for (const [v, r] of map) while (left >= v) { out += r; left -= v; }
  return out;
};

// Template lines -> draft bill lines: new ids, kind/group copied, quantities left empty.
export const applyTemplate = (
  templateItems: Pick<BillTemplateItem, "name" | "kind" | "groupLabel" | "sortOrder">[],
  billId: string,
  areaId: string,
  rates: Map<string, number> = new Map(), // normaliseBillName -> catalogue defaultRate
): BillItem[] =>
  [...templateItems]
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map((t, idx) => ({
      id: newBillId("bill-item"),
      billId,
      areaId,
      name: t.name,
      unit: t.kind === "foot" ? "ft" : "point",
      qty: 0,
      rate: rates.get(normaliseBillName(t.name)) ?? 0,
      amount: 0,
      sortOrder: idx,
      kind: t.kind,
      feet: t.kind === "foot" ? 0 : null,
      groupLabel: null,
      noteText: null,
    }));

export const billPaid = (income: { amount: number }[]): number =>
  round2(income.reduce((s, i) => s + i.amount, 0));

// negative when overpaid
export const billDue = (total: number, paid: number): number => round2(total - paid);

// Bills keep growing after they are sent; only a sent quotation is a fixed offer.
export const isBillEditable = (bill: Pick<Bill, "status" | "docType">): boolean =>
  bill.status === "draft" || bill.docType === "bill";

export const deriveBillStatus = (status: Bill["status"], total: number, paid: number): BillDisplayStatus => {
  if (status === "draft") return "draft";
  if (total > 0 && paid >= total) return "paid";
  if (paid > 0) return "part_paid";
  return "sent";
};

export const nextBillNumber = (existingNumbers: string[], year: number, prefix = "B"): string => {
  const re = new RegExp(`^${prefix}-${year}-(\\d+)$`);
  const max = existingNumbers.reduce((m, n) => {
    const hit = re.exec(n);
    return hit ? Math.max(m, parseInt(hit[1], 10)) : m;
  }, 0);
  return `${prefix}-${year}-${String(max + 1).padStart(3, "0")}`;
};

let idCounter = 0;
// Date.now() alone collides when a loop inserts many rows in one millisecond.
export const newBillId = (prefix: string): string => `${prefix}-${Date.now()}-${idCounter++}`;

type TotalsRow = { bill: { docType: string }; status: string; total: number; paid: number };

// Drafts are not billed yet and quotations are not money owed, so totals count sent bills only.
export const billTotals = (rows: TotalsRow[]): { billed: number; received: number; balance: number; any: boolean } => {
  const sent = rows.filter((r) => r.status !== "draft" && r.bill.docType !== "quotation");
  const billed = round2(sent.reduce((s, r) => s + r.total, 0));
  const received = round2(sent.reduce((s, r) => s + r.paid, 0));
  return { billed, received, balance: round2(billed - received), any: sent.length > 0 };
};
