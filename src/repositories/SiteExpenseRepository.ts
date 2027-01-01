import type { SiteExpense } from "@/models";
import { executeSql, mapRows } from "./common";
import { round2 } from "@/utils/formatters";
const tableName = "site_expenses";
const baseQuery = `SELECT * FROM ${tableName}`;
const SITE_EXPENSE_UPDATE_FIELDS = new Set<keyof SiteExpense>([
  "siteId",
  "amount",
  "date",
  "month",
  "category",
  "description",
  "updatedAt",
]);

export const SiteExpenseRepository = {
  async listBySite(siteId: string): Promise<SiteExpense[]> {
    const result = await executeSql<any>(
      `${baseQuery} WHERE siteId = ? ORDER BY date DESC, createdAt DESC;`,
      [siteId],
    );
    return mapRows<SiteExpense>(result);
  },

  async listBySiteAndMonth(
    siteId: string,
    month: string,
  ): Promise<SiteExpense[]> {
    const result = await executeSql<any>(
      `${baseQuery} WHERE siteId = ? AND month = ? ORDER BY date DESC, createdAt DESC;`,
      [siteId, month],
    );
    return mapRows<SiteExpense>(result);
  },

  async listByMonth(month: string): Promise<SiteExpense[]> {
    const result = await executeSql<any>(
      `${baseQuery} WHERE month = ? ORDER BY date DESC, createdAt DESC;`,
      [month],
    );
    return mapRows<SiteExpense>(result);
  },

  // month is yyyy-MM, inclusive.
  async listSince(month: string): Promise<SiteExpense[]> {
    const result = await executeSql<any>(
      `${baseQuery} WHERE month >= ? ORDER BY date DESC, createdAt DESC;`,
      [month],
    );
    return mapRows<SiteExpense>(result);
  },

  async listAll(): Promise<SiteExpense[]> {
    const result = await executeSql<any>(
      `${baseQuery} ORDER BY date DESC, createdAt DESC;`,
    );
    return mapRows<SiteExpense>(result);
  },

  async create(entry: SiteExpense): Promise<void> {
    await executeSql(
      `INSERT INTO ${tableName} (id, siteId, amount, date, month, category, description, createdAt, updatedAt)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?);`,
      [
        entry.id,
        entry.siteId,
        round2(entry.amount),
        entry.date,
        entry.month,
        entry.category ?? null,
        entry.description ?? null,
        entry.createdAt,
        entry.updatedAt,
      ],
    );
  },

  async update(id: string, updates: Partial<SiteExpense>): Promise<void> {
    const fields: string[] = [];
    const values: (string | number | null)[] = [];
    for (const [key, value] of Object.entries(updates)) {
      if (!SITE_EXPENSE_UPDATE_FIELDS.has(key as keyof SiteExpense)) {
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
