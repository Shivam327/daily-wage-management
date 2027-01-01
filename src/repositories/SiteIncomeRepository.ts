import type { SiteIncome } from "@/models";
import { executeSql, mapRows } from "./common";
import { round2 } from "@/utils/formatters";

const tableName = "site_income";
const baseQuery = `SELECT * FROM ${tableName}`;

const SITE_INCOME_UPDATE_FIELDS = new Set<keyof SiteIncome>([
  "siteId",
  "amount",
  "date",
  "month",
  "paymentMode",
  "paymentType",
  "description",
  "billId",
  "updatedAt",
]);

export const SiteIncomeRepository = {
  async listBySite(siteId: string): Promise<SiteIncome[]> {
    const result = await executeSql<any>(
      `${baseQuery} WHERE siteId = ? ORDER BY date DESC, createdAt DESC;`,
      [siteId],
    );
    return mapRows<SiteIncome>(result);
  },

  async listBySiteAndMonth(
    siteId: string,
    month: string,
  ): Promise<SiteIncome[]> {
    const result = await executeSql<any>(
      `${baseQuery} WHERE siteId = ? AND month = ? ORDER BY date DESC, createdAt DESC;`,
      [siteId, month],
    );
    return mapRows<SiteIncome>(result);
  },

  async listByMonth(month: string): Promise<SiteIncome[]> {
    const result = await executeSql<any>(
      `${baseQuery} WHERE month = ? ORDER BY date DESC, createdAt DESC;`,
      [month],
    );
    return mapRows<SiteIncome>(result);
  },

  // month is yyyy-MM, inclusive.
  async listSince(month: string): Promise<SiteIncome[]> {
    const result = await executeSql<any>(
      `${baseQuery} WHERE month >= ? ORDER BY date DESC, createdAt DESC;`,
      [month],
    );
    return mapRows<SiteIncome>(result);
  },

  async listAll(): Promise<SiteIncome[]> {
    const result = await executeSql<any>(
      `${baseQuery} ORDER BY date DESC, createdAt DESC;`,
    );
    return mapRows<SiteIncome>(result);
  },

  async create(entry: SiteIncome): Promise<void> {
    await executeSql(
      `INSERT INTO ${tableName} (id, siteId, amount, date, month, paymentMode, paymentType, description, billId, createdAt, updatedAt)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
      [
        entry.id,
        entry.siteId,
        round2(entry.amount),
        entry.date,
        entry.month,
        entry.paymentMode ?? null,
        entry.paymentType ?? null,
        entry.description ?? null,
        entry.billId ?? null,
        entry.createdAt,
        entry.updatedAt,
      ],
    );
  },

  async update(id: string, updates: Partial<SiteIncome>): Promise<void> {
    const fields: string[] = [];
    const values: (string | number | null)[] = [];
    for (const [key, value] of Object.entries(updates)) {
      if (!SITE_INCOME_UPDATE_FIELDS.has(key as keyof SiteIncome)) {
        continue;
      }
      fields.push(`${key} = ?`);
      const v = key === "amount" && typeof value === "number" ? round2(value) : value;
      values.push((v as string | number | null | undefined) ?? null);
    }
    if (fields.length === 0) {
      return;
    }
    values.push(id);
    await executeSql(
      `UPDATE ${tableName} SET ${fields.join(", ")} WHERE id = ?;`,
      values,
    );
  },

  async delete(id: string): Promise<void> {
    await executeSql(`DELETE FROM ${tableName} WHERE id = ?;`, [id]);
  },
};
