import type { BillCatalogItem } from "@/models";
import { round2 } from "@/utils/formatters";
import { normaliseBillName } from "@/constants/billCatalog";
import { inTransaction, seedBillCatalogV2 } from "@/db/migrations";
import { executeSql, mapRows } from "./common";

const tableName = "bill_catalog_items";

const UPDATE_FIELDS = new Set<keyof BillCatalogItem>(["name", "kind", "unit", "defaultRate", "updatedAt"]);

export const BillCatalogRepository = {
  async list(): Promise<BillCatalogItem[]> {
    const result = await executeSql<any>(`SELECT * FROM ${tableName} ORDER BY name ASC;`);
    return mapRows<BillCatalogItem>(result);
  },

  async create(item: BillCatalogItem): Promise<void> {
    await executeSql(
      `INSERT INTO ${tableName} (id, name, kind, unit, defaultRate, createdAt, updatedAt) VALUES (?, ?, ?, ?, ?, ?, ?);`,
      [item.id, item.name.trim(), item.kind ?? "point", item.unit ?? "", round2(item.defaultRate || 0), item.createdAt, item.updatedAt],
    );
  },

  async upsert(item: BillCatalogItem): Promise<void> {
    await executeSql(
      `INSERT OR REPLACE INTO ${tableName} (id, name, kind, unit, defaultRate, createdAt, updatedAt) VALUES (?, ?, ?, ?, ?, ?, ?);`,
      [item.id, item.name.trim(), item.kind ?? "point", item.unit ?? "", round2(item.defaultRate || 0), item.createdAt, item.updatedAt],
    );
  },

  async update(id: string, updates: Partial<BillCatalogItem>): Promise<void> {
    const fields: string[] = [];
    const values: (string | number | null)[] = [];
    for (const [key, value] of Object.entries(updates)) {
      if (!UPDATE_FIELDS.has(key as keyof BillCatalogItem)) continue;
      fields.push(`${key} = ?`);
      const v = key === "defaultRate" && typeof value === "number" ? round2(value) : value;
      values.push((v as string | number | null | undefined) ?? null);
    }
    if (fields.length === 0) return;
    values.push(id);
    await executeSql(`UPDATE ${tableName} SET ${fields.join(", ")} WHERE id = ?;`, values);
  },

  // normalised name -> base price, for applyTemplate and the item sheet prefill
  async ratesByName(): Promise<Map<string, number>> {
    return new Map((await BillCatalogRepository.list()).map((c) => [normaliseBillName(c.name), c.defaultRate || 0]));
  },

  async delete(id: string): Promise<void> {
    await executeSql(`DELETE FROM ${tableName} WHERE id = ?;`, [id]);
  },

  // One transaction; do not call from inside another inTransaction.
  async bulkDelete(ids: string[]): Promise<void> {
    if (!ids.length) return;
    await inTransaction(async () => {
      for (let i = 0; i < ids.length; i += 500) {
        const chunk = ids.slice(i, i + 500);
        await executeSql(`DELETE FROM ${tableName} WHERE id IN (${chunk.map(() => "?").join(",")});`, chunk);
      }
    });
  },

  async bulkUpdate(ids: string[], changes: { defaultRate?: number; kind?: BillCatalogItem["kind"] }): Promise<void> {
    const sets: string[] = [];
    const vals: (string | number)[] = [];
    if (changes.defaultRate !== undefined) {
      sets.push("defaultRate = ?");
      vals.push(round2(changes.defaultRate));
    }
    if (changes.kind !== undefined) {
      sets.push("kind = ?", "unit = ?");
      vals.push(changes.kind, changes.kind === "foot" ? "ft" : "point");
    }
    if (!ids.length || !sets.length) return;
    sets.push("updatedAt = ?");
    vals.push(new Date().toISOString());
    await inTransaction(async () => {
      for (let i = 0; i < ids.length; i += 500) {
        const chunk = ids.slice(i, i + 500);
        await executeSql(
          `UPDATE ${tableName} SET ${sets.join(", ")} WHERE id IN (${chunk.map(() => "?").join(",")});`,
          [...vals, ...chunk],
        );
      }
    });
  },

  async clearAll(): Promise<void> {
    await executeSql(`DELETE FROM ${tableName};`);
  },

  seedDefaults: seedBillCatalogV2,
};
