import type { Worker, WorkerStatus } from "@/models";
import { executeSql, mapRows } from "./common";
import { round2 } from "@/utils/formatters";

const tableName = "workers";
const baseQuery = `SELECT * FROM ${tableName}`;

const WORKER_UPDATE_FIELDS = new Set<keyof Worker>([
  "name",
  "phone",
  "dailyWage",
  "notes",
  "status",
  "updatedAt",
]);

export const WorkerRepository = {
  async list(params?: { status?: WorkerStatus }): Promise<Worker[]> {
    const status = params?.status;
    if (status) {
      const result = await executeSql<any>(
        `${baseQuery} WHERE status = ? ORDER BY name ASC;`,
        [status],
      );
      return mapRows<Worker>(result);
    }
    const result = await executeSql<any>(`${baseQuery} ORDER BY name ASC;`);
    return mapRows<Worker>(result);
  },

  async getById(id: string): Promise<Worker | null> {
    const result = await executeSql<any>(`${baseQuery} WHERE id = ?;`, [id]);
    const rows = mapRows<Worker>(result);
    return rows[0] ?? null;
  },

  async getByPhone(phone: string): Promise<Worker | null> {
    const normalizedPhone = phone.trim().replace(/\D/g, "");
    const result = await executeSql<any>(
      `${baseQuery}
       WHERE phone = ?
          OR REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(phone, ' ', ''), '-', ''), '(', ''), ')', ''), '+', '') = ?
       LIMIT 1;`,
      [phone.trim(), normalizedPhone],
    );
    const rows = mapRows<Worker>(result);
    return rows[0] ?? null;
  },

  async create(worker: Worker): Promise<void> {
    await executeSql(
      `INSERT INTO ${tableName} (id, name, phone, dailyWage, notes, status, createdAt, updatedAt)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?);`,
      [
        worker.id,
        worker.name.trim(),
        worker.phone.trim(),
        round2(worker.dailyWage),
        worker.notes ?? null,
        worker.status,
        worker.createdAt,
        worker.updatedAt,
      ],
    );
  },

  async update(id: string, updates: Partial<Worker>): Promise<void> {
    const fields: string[] = [];
    const values: (string | number | null)[] = [];
    for (const [key, rawValue] of Object.entries(updates)) {
      if (!WORKER_UPDATE_FIELDS.has(key as keyof Worker)) {
        continue;
      }
      fields.push(`${key} = ?`);
      const value =
        key === "name" || key === "phone"
          ? String(rawValue ?? "").trim()
          : key === "dailyWage" && typeof rawValue === "number"
            ? round2(rawValue)
            : rawValue;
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
