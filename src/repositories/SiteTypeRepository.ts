import type { SiteType } from "@/models";
import { DEFAULT_SITE_TYPES } from "@/constants/siteTypes";
import { executeSql, mapRows, toBool } from "./common";
const tableName = "site_types";
const baseQuery = `SELECT * FROM ${tableName}`;

const mapSiteTypeRow = (row: {
  id: string;
  name: string;
  isDefault: number;
  createdAt: string;
  updatedAt: string;
}): SiteType => ({
  id: row.id,
  name: row.name,
  isDefault: toBool(row.isDefault),
  createdAt: row.createdAt,
  updatedAt: row.updatedAt,
});

export const SiteTypeRepository = {
  async list(): Promise<SiteType[]> {
    const result = await executeSql<any>(
      `${baseQuery} ORDER BY isDefault DESC, name ASC;`,
    );
    return mapRows(result).map(mapSiteTypeRow);
  },

  async create(siteType: SiteType): Promise<void> {
    await executeSql(
      `INSERT INTO ${tableName} (id, name, isDefault, createdAt, updatedAt)
       VALUES (?, ?, ?, ?, ?);`,
      [
        siteType.id,
        siteType.name.trim(),
        siteType.isDefault ? 1 : 0,
        siteType.createdAt,
        siteType.updatedAt,
      ],
    );
  },

  async upsert(siteType: SiteType): Promise<void> {
    await executeSql(
      `INSERT OR REPLACE INTO ${tableName} (id, name, isDefault, createdAt, updatedAt)
       VALUES (?, ?, ?, ?, ?);`,
      [
        siteType.id,
        siteType.name.trim(),
        siteType.isDefault ? 1 : 0,
        siteType.createdAt,
        siteType.updatedAt,
      ],
    );
  },

  async update(id: string, updates: Partial<SiteType>): Promise<void> {
    const fields: string[] = [];
    const values: (string | number | null)[] = [];
    if (updates.name !== undefined) {
      fields.push("name = ?");
      values.push(updates.name.trim());
    }
    if (updates.isDefault !== undefined) {
      fields.push("isDefault = ?");
      values.push(updates.isDefault ? 1 : 0);
    }
    if (updates.updatedAt !== undefined) {
      fields.push("updatedAt = ?");
      values.push(updates.updatedAt);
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
    await executeSql(
      `DELETE FROM ${tableName} WHERE id = ? AND isDefault = 0;`,
      [id],
    );
  },

  async seedDefaults(): Promise<void> {
    const now = new Date().toISOString();
    for (const { id, name } of DEFAULT_SITE_TYPES) {
      await executeSql(
        `INSERT OR IGNORE INTO ${tableName} (id, name, isDefault, createdAt, updatedAt)
         VALUES (?, ?, 1, ?, ?);`,
        [id, name, now, now],
      );
    }
  },
};
