import type { Bill, BillArea, BillItem, SiteIncome } from "@/models";
import { inTransaction } from "@/db/migrations";
import { lineAmount, nextBillNumber } from "@/utils/billMath";
import { round2 } from "@/utils/formatters";
import { executeSql, mapRows } from "./common";

const tableName = "bills";

const BILL_UPDATE_FIELDS = new Set<keyof Bill>([
  "siteId",
  "title",
  "billDate",
  "status",
  "notes",
  "pdfUri",
  "sentAt",
  "updatedAt",
]);

const insertArea = (a: BillArea, billId: string) =>
  executeSql(`INSERT INTO bill_areas (id, billId, name, sortOrder, repeatCount) VALUES (?, ?, ?, ?, ?);`, [
    a.id,
    billId,
    a.name,
    a.sortOrder,
    a.repeatCount > 0 ? Math.floor(a.repeatCount) : 1,
  ]);

// point/foot lines: rate per line, amount stored = qty|feet x rate; extras: fixed amount.
const insertItem = (i: BillItem, billId: string) => {
  const kind = i.kind ?? "point";
  return executeSql(
    `INSERT INTO bill_items (id, billId, areaId, name, unit, qty, rate, amount, sortOrder, kind, feet, groupLabel, noteText)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
    [
      i.id,
      billId,
      i.areaId,
      i.name,
      i.unit ?? "",
      kind === "point" ? i.qty || 0 : 0,
      kind === "extra" ? 0 : round2(i.rate || 0),
      kind === "extra" ? round2(i.amount || 0) : lineAmount({ ...i, kind }),
      i.sortOrder,
      kind,
      kind === "foot" ? i.feet ?? 0 : null,
      i.groupLabel ?? null,
      i.noteText ?? null,
    ],
  );
};

const insertAreaRows = async (billId: string, areas: BillArea[], items: BillItem[]) => {
  for (const a of areas) await insertArea(a, billId);
  for (const i of items) await insertItem(i, billId);
};

export const BillRepository = {
  async listBySite(siteId: string): Promise<Bill[]> {
    const result = await executeSql<any>(
      `SELECT * FROM ${tableName} WHERE siteId = ? ORDER BY billDate DESC, createdAt DESC;`,
      [siteId],
    );
    return mapRows<Bill>(result);
  },

  async listAll(): Promise<Bill[]> {
    const result = await executeSql<any>(`SELECT * FROM ${tableName} ORDER BY billDate DESC, createdAt DESC;`);
    return mapRows<Bill>(result);
  },

  async getById(id: string): Promise<Bill | null> {
    const result = await executeSql<any>(`SELECT * FROM ${tableName} WHERE id = ?;`, [id]);
    return mapRows<Bill>(result)[0] ?? null;
  },

  async getFull(id: string): Promise<{ bill: Bill; areas: BillArea[]; items: BillItem[] } | null> {
    const bill = await BillRepository.getById(id);
    if (!bill) return null;
    const areas = mapRows<BillArea>(
      await executeSql<any>(`SELECT * FROM bill_areas WHERE billId = ? ORDER BY sortOrder ASC;`, [id]),
    );
    const items = mapRows<BillItem>(
      await executeSql<any>(`SELECT * FROM bill_items WHERE billId = ? ORDER BY sortOrder ASC;`, [id]),
    );
    return { bill, areas, items };
  },

  async create(bill: Bill): Promise<void> {
    await executeSql(
      `INSERT INTO ${tableName} (id, siteId, billNumber, title, billDate, status, notes, pdfUri, sentAt, createdAt, updatedAt, docType, sourceId)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
      [
        bill.id,
        bill.siteId,
        bill.billNumber,
        bill.title ?? null,
        bill.billDate,
        bill.status,
        bill.notes ?? null,
        bill.pdfUri ?? null,
        bill.sentAt ?? null,
        bill.createdAt,
        bill.updatedAt,
        bill.docType === "quotation" ? "quotation" : "bill",
        bill.sourceId ?? null,
      ],
    );
  },

  async update(id: string, updates: Partial<Bill>): Promise<void> {
    const fields: string[] = [];
    const values: (string | number | null)[] = [];
    for (const [key, value] of Object.entries(updates)) {
      if (!BILL_UPDATE_FIELDS.has(key as keyof Bill)) continue;
      fields.push(`${key} = ?`);
      values.push((value as string | number | null | undefined) ?? null);
    }
    if (fields.length === 0) return;
    values.push(id);
    await executeSql(`UPDATE ${tableName} SET ${fields.join(", ")} WHERE id = ?;`, values);
  },

  // Callers guard "drafts only"; this just removes the bill and its children atomically.
  async delete(id: string): Promise<void> {
    await inTransaction(async () => {
      await executeSql(`DELETE FROM bill_items WHERE billId = ?;`, [id]);
      await executeSql(`DELETE FROM bill_areas WHERE billId = ?;`, [id]);
      await executeSql(`DELETE FROM ${tableName} WHERE id = ?;`, [id]);
    });
  },

  // inTransaction is not re-entrant: use the Raw variant when already inside one.
  async replaceAreasAndItemsRaw(billId: string, areas: BillArea[], items: BillItem[]): Promise<void> {
    await executeSql(`DELETE FROM bill_items WHERE billId = ?;`, [billId]);
    await executeSql(`DELETE FROM bill_areas WHERE billId = ?;`, [billId]);
    await insertAreaRows(billId, areas, items);
  },

  async replaceAreasAndItems(billId: string, areas: BillArea[], items: BillItem[]): Promise<void> {
    await inTransaction(() => BillRepository.replaceAreasAndItemsRaw(billId, areas, items));
  },

  // Used by backup restore (already inside a transaction); stores amount as given, rounded.
  async createArea(a: BillArea): Promise<void> {
    await insertArea(a, a.billId);
  },

  async createItem(i: BillItem): Promise<void> {
    await insertItem({ ...i, kind: i.kind ?? "point" }, i.billId);
  },

  // Bills (B-) and quotations (Q-) are counted separately.
  async nextNumber(year: number, docType: Bill["docType"] = "bill"): Promise<string> {
    const prefix = docType === "quotation" ? "Q" : "B";
    const result = await executeSql<any>(`SELECT billNumber FROM ${tableName} WHERE billNumber LIKE ?;`, [
      `${prefix}-${year}-%`,
    ]);
    return nextBillNumber(
      mapRows<{ billNumber: string }>(result).map((r) => r.billNumber),
      year,
      prefix,
    );
  },

  async getConvertedBillId(quotationId: string): Promise<string | null> {
    const result = await executeSql<any>(`SELECT id FROM ${tableName} WHERE sourceId = ? LIMIT 1;`, [quotationId]);
    return mapRows<{ id: string }>(result)[0]?.id ?? null;
  },

  async listIncomeForBill(billId: string): Promise<SiteIncome[]> {
    const result = await executeSql<any>(
      `SELECT * FROM site_income WHERE billId = ? ORDER BY date DESC, createdAt DESC;`,
      [billId],
    );
    return mapRows<SiteIncome>(result);
  },
};
