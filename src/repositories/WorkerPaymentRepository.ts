import type { WorkerPayment } from "@/models";
import { executeSql, mapRows } from "./common";
import { round2 } from "@/utils/formatters";
const tableName = "worker_payments";
const baseQuery = `SELECT * FROM ${tableName}`;
const WORKER_PAYMENT_UPDATE_FIELDS = new Set<keyof WorkerPayment>([
  "workerId",
  "siteId",
  "amount",
  "date",
  "month",
  "paymentMode",
  "paymentType",
  "description",
  "updatedAt",
]);

export type WorkerPaymentWithSite = WorkerPayment & {
  siteName?: string | null;
};

export type WorkerPaymentWithWorker = WorkerPayment & {
  workerName: string;
  workerDailyWage: number;
};

export const WorkerPaymentRepository = {
  async listByWorker(workerId: string): Promise<WorkerPaymentWithSite[]> {
    const result = await executeSql<any>(
      `SELECT p.*, s.name AS siteName
       FROM ${tableName} p
       LEFT JOIN sites s ON s.id = p.siteId
       WHERE p.workerId = ?
       ORDER BY p.date DESC, p.createdAt DESC;`,
      [workerId],
    );
    return mapRows<WorkerPaymentWithSite>(result);
  },
  async listByWorkerAndMonth(
    workerId: string,
    month: string,
  ): Promise<WorkerPaymentWithSite[]> {
    const result = await executeSql<any>(
      `SELECT p.*, s.name AS siteName
       FROM ${tableName} p
       LEFT JOIN sites s ON s.id = p.siteId
       WHERE p.workerId = ? AND p.month = ?
       ORDER BY p.date DESC, p.createdAt DESC;`,
      [workerId, month],
    );
    return mapRows<WorkerPaymentWithSite>(result);
  },

  async listBySite(siteId: string): Promise<WorkerPaymentWithWorker[]> {
    const result = await executeSql<any>(
      `SELECT p.*, w.name AS workerName, w.dailyWage AS workerDailyWage
       FROM ${tableName} p
       JOIN workers w ON w.id = p.workerId
       WHERE p.siteId = ?
       ORDER BY p.date DESC, p.createdAt DESC;`,
      [siteId],
    );
    return mapRows<WorkerPaymentWithWorker>(result);
  },
  async listBySiteAndMonth(
    siteId: string,
    month: string,
  ): Promise<WorkerPaymentWithWorker[]> {
    const result = await executeSql<any>(
      `SELECT p.*, w.name AS workerName, w.dailyWage AS workerDailyWage
       FROM ${tableName} p
       JOIN workers w ON w.id = p.workerId
       WHERE p.siteId = ? AND p.month = ?
       ORDER BY p.date DESC, p.createdAt DESC;`,
      [siteId, month],
    );
    return mapRows<WorkerPaymentWithWorker>(result);
  },

  async listByMonth(month: string): Promise<WorkerPayment[]> {
    const result = await executeSql<any>(
      `${baseQuery} WHERE month = ? ORDER BY date DESC, createdAt DESC;`,
      [month],
    );
    return mapRows<WorkerPayment>(result);
  },

  // month is yyyy-MM, inclusive.
  async listSince(month: string): Promise<WorkerPayment[]> {
    const result = await executeSql<any>(
      `${baseQuery} WHERE month >= ? ORDER BY date DESC, createdAt DESC;`,
      [month],
    );
    return mapRows<WorkerPayment>(result);
  },

  async getPaidByWorker(): Promise<Map<string, number>> {
    const result = await executeSql<any>(
      `SELECT workerId, COALESCE(SUM(amount), 0) AS paid FROM ${tableName} GROUP BY workerId;`,
    );
    return new Map(mapRows<{ workerId: string; paid: number }>(result).map((r) => [r.workerId, r.paid]));
  },

  async listAll(): Promise<WorkerPayment[]> {
    const result = await executeSql<any>(
      `${baseQuery} ORDER BY date DESC, createdAt DESC;`,
    );
    return mapRows<WorkerPayment>(result);
  },

  async create(entry: WorkerPayment): Promise<void> {
    await executeSql(
      `INSERT INTO ${tableName} (id, workerId, siteId, amount, date, month, paymentMode, paymentType, description, createdAt, updatedAt)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
      [
        entry.id,
        entry.workerId,
        entry.siteId ?? null,
        round2(entry.amount),
        entry.date,
        entry.month,
        entry.paymentMode ?? null,
        entry.paymentType ?? null,
        entry.description ?? null,
        entry.createdAt,
        entry.updatedAt,
      ],
    );
  },

  async update(id: string, updates: Partial<WorkerPayment>): Promise<void> {
    const fields: string[] = [];
    const values: (string | number | null)[] = [];
    for (const [key, value] of Object.entries(updates)) {
      if (!WORKER_PAYMENT_UPDATE_FIELDS.has(key as keyof WorkerPayment)) {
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
