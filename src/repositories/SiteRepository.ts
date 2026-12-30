import type { Site, SiteStatus } from "@/models";
import { executeSql, mapRows } from "./common";
const tableName = "sites";
const baseQuery = `SELECT * FROM ${tableName}`;
const SITE_UPDATE_FIELDS = new Set<keyof Site>([
  "name",
  "description",
  "clientName",
  "clientPhone",
  "address",
  "siteTypeId",
  "status",
  "startDate",
  "endDate",
  "contractAmount",
  "updatedAt",
]);

export const SiteRepository = {
  async list(params?: { status?: SiteStatus }): Promise<Site[]> {
    if (params?.status) {
      const result = await executeSql<any>(
        `${baseQuery} WHERE status = ? ORDER BY createdAt DESC;`,
        [params.status],
      );
      return mapRows<Site>(result);
    }
    const result = await executeSql<any>(
      `${baseQuery} ORDER BY CASE WHEN status = 'active' THEN 0 ELSE 1 END, createdAt DESC;`,
    );
    return mapRows<Site>(result);
  },

  async getById(id: string): Promise<Site | null> {
    const result = await executeSql<any>(`${baseQuery} WHERE id = ?;`, [id]);
    const rows = mapRows<Site>(result);
    return rows[0] ?? null;
  },

  async create(site: Site): Promise<void> {
    await executeSql(
      `INSERT INTO ${tableName} (
         id, name, description, clientName, clientPhone, address, siteTypeId, status,
         startDate, endDate, contractAmount, createdAt, updatedAt
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
      [
        site.id,
        site.name.trim(),
        site.description ?? null,
        site.clientName.trim(),
        site.clientPhone ?? null,
        site.address ?? null,
        site.siteTypeId,
        site.status,
        site.startDate ?? null,
        site.endDate ?? null,
        site.contractAmount ?? null,
        site.createdAt,
        site.updatedAt,
      ],
    );
  },

  async update(id: string, updates: Partial<Site>): Promise<void> {
    const fields: string[] = [];
    const values: (string | number | null)[] = [];
    for (const [key, value] of Object.entries(updates)) {
      if (!SITE_UPDATE_FIELDS.has(key as keyof Site)) {
        continue;
      }
      fields.push(`${key} = ?`);
      values.push((value as string | number | null | undefined) ?? null);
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
};
