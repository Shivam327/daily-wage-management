import type { Attendance, AttendanceStatus, Site, Worker } from "@/models";
import { addMonthsToMonthString } from "@/utils/date";
import { round2 } from "@/utils/formatters";
import { executeSql, mapRows } from "./common";

const monthRange = (month: string): [string, string] => [
  `${month}-01`,
  `${addMonthsToMonthString(month, 1)}-01`,
];

const tableName = "attendance";
const baseQuery = `SELECT * FROM ${tableName}`;
export type AttendanceWithWorker = Attendance & {
  workerName: string;
  workerDailyWage: number;
};
export type SiteWorker = Pick<Worker, "id" | "name" | "phone" | "dailyWage">;
export type DailySummary = {
  present: number;
  absent: number;
  totalCost: number;
};
export type SiteDailyCount = {
  siteId: string;
  siteName: string;
  present: number;
  absent: number;
  wageCost: number;
};
export type WorkerMonthlyStat = {
  workerId: string;
  workerName: string;
  dailyWage: number;
  presentDays: number;
  absentDays: number;
  totalEarned: number;
};
export type SiteMonthlyCount = {
  siteId: string;
  siteName: string;
  present: number;
  absent: number;
  wageCost: number;
};
export type WorkerDailySite = {
  siteId: string;
  siteName: string;
  status: AttendanceStatus;
  wage?: number | null;
};
export type WorkerWorkedSite = Pick<Site, "id" | "name"> & {
  attendanceDays: number;
  lastWorkedDate: string;
};
export type WorkerMonthlySite = {
  siteId: string;
  siteName: string;
  presentDays: number;
  absentDays: number;
  totalEarned: number;
};
export type WorkerDailyCount = {
  workerId: string;
  workerName: string;
  dailyWage: number;
  present: number;
  absent: number;
  wageCost: number;
  siteCount: number;
};

export const AttendanceRepository = {
  // date is yyyy-MM-dd, inclusive.
  async listSince(date: string): Promise<Attendance[]> {
    const result = await executeSql<any>(
      "SELECT * FROM attendance WHERE date >= ? ORDER BY date DESC, createdAt DESC;",
      [date],
    );
    return mapRows<Attendance>(result);
  },

  async listAll(): Promise<Attendance[]> {
    const result = await executeSql<any>(
      "SELECT * FROM attendance ORDER BY date DESC, createdAt DESC;",
    );
    return mapRows<Attendance>(result);
  },

  async upsert(record: Attendance): Promise<void> {
    await executeSql(
      `INSERT INTO ${tableName} (id, workerId, siteId, date, status, wage, createdAt, updatedAt)
       VALUES (?, ?, ?, ?, ?, COALESCE(?, (SELECT dailyWage FROM workers WHERE id = ?)), ?, ?)
       ON CONFLICT(workerId, siteId, date) DO UPDATE SET
         status = excluded.status,
         wage = COALESCE(${tableName}.wage, excluded.wage),
         updatedAt = excluded.updatedAt;`,
      [
        record.id,
        record.workerId,
        record.siteId,
        record.date,
        record.status,
        record.wage == null ? null : round2(record.wage),
        record.workerId,
        record.createdAt,
        record.updatedAt,
      ],
    );
  },

  async delete(workerId: string, siteId: string, date: string): Promise<void> {
    await executeSql(
      `DELETE FROM ${tableName} WHERE workerId = ? AND siteId = ? AND date = ?;`,
      [workerId, siteId, date],
    );
  },

  async listBySiteAndDate(siteId: string, date: string): Promise<Attendance[]> {
    const result = await executeSql<any>(
      `${baseQuery} WHERE siteId = ? AND date = ? ORDER BY createdAt ASC;`,
      [siteId, date],
    );
    return mapRows<Attendance>(result);
  },

  async listByWorkerAndMonth(
    workerId: string,
    month: string,
  ): Promise<Attendance[]> {
    const result = await executeSql<any>(
      `${baseQuery} WHERE workerId = ? AND date >= ? AND date < ? ORDER BY date DESC;`,
      [workerId, ...monthRange(month)],
    );
    return mapRows<Attendance>(result);
  },
  async listByWorker(workerId: string): Promise<Attendance[]> {
    const result = await executeSql<any>(
      `${baseQuery} WHERE workerId = ? ORDER BY date DESC, createdAt DESC;`,
      [workerId],
    );
    return mapRows<Attendance>(result);
  },
  async listBySite(siteId: string): Promise<AttendanceWithWorker[]> {
    const result = await executeSql<any>(
      `SELECT a.*, w.name AS workerName, w.dailyWage AS workerDailyWage
       FROM ${tableName} a
       JOIN workers w ON w.id = a.workerId
       WHERE a.siteId = ?
       ORDER BY a.date DESC, w.name ASC;`,
      [siteId],
    );
    return mapRows<AttendanceWithWorker>(result);
  },

  async listBySiteAndMonth(
    siteId: string,
    month: string,
  ): Promise<AttendanceWithWorker[]> {
    const result = await executeSql<any>(
      `SELECT a.*, w.name AS workerName, w.dailyWage AS workerDailyWage
       FROM ${tableName} a
       JOIN workers w ON w.id = a.workerId
       WHERE a.siteId = ? AND a.date >= ? AND a.date < ?
       ORDER BY a.date DESC, w.name ASC;`,
      [siteId, ...monthRange(month)],
    );
    return mapRows<AttendanceWithWorker>(result);
  },

  async listWorkersBySite(siteId: string): Promise<SiteWorker[]> {
    const result = await executeSql<any>(
      `SELECT DISTINCT w.id, w.name, w.phone, w.dailyWage
       FROM workers w
       JOIN ${tableName} a ON a.workerId = w.id
       WHERE a.siteId = ?
       ORDER BY w.name ASC;`,
      [siteId],
    );
    return mapRows<SiteWorker>(result);
  },
  async getDailySummary(date: string): Promise<DailySummary> {
    const result = await executeSql<any>(
      `SELECT
         COUNT(DISTINCT CASE WHEN a.status = 'present' THEN a.workerId END) AS present, -- people, not rows: one worker at two sites counts once
         COALESCE(SUM(CASE WHEN a.status = 'absent' THEN 1 ELSE 0 END), 0) AS absent,
         COALESCE(SUM(CASE WHEN a.status = 'present' THEN COALESCE(a.wage, 0) ELSE 0 END), 0) AS totalCost
       FROM ${tableName} a
       JOIN workers w ON w.id = a.workerId
       WHERE a.date = ?;`,
      [date],
    );
    const row = mapRows<DailySummary>(result)[0];
    return row ?? { present: 0, absent: 0, totalCost: 0 };
  },
  async getSiteDailyCounts(date: string): Promise<SiteDailyCount[]> {
    const result = await executeSql<any>(
      `SELECT
         s.id AS siteId,
         s.name AS siteName,
         COALESCE(SUM(CASE WHEN a.status = 'present' THEN 1 ELSE 0 END), 0) AS present,
         COALESCE(SUM(CASE WHEN a.status = 'absent' THEN 1 ELSE 0 END), 0) AS absent,
         COALESCE(SUM(CASE WHEN a.status = 'present' THEN COALESCE(a.wage, 0) ELSE 0 END), 0) AS wageCost
       FROM ${tableName} a
       JOIN sites s ON s.id = a.siteId
       JOIN workers w ON w.id = a.workerId
       WHERE a.date = ?
       GROUP BY s.id, s.name
       ORDER BY s.name ASC;`,
      [date],
    );
    return mapRows<SiteDailyCount>(result);
  },
  async getSiteMonthlyCounts(month: string): Promise<SiteMonthlyCount[]> {
    const result = await executeSql<any>(
      `SELECT
         s.id AS siteId,
         s.name AS siteName,
         COALESCE(SUM(CASE WHEN a.status = 'present' THEN 1 ELSE 0 END), 0) AS present,
         COALESCE(SUM(CASE WHEN a.status = 'absent' THEN 1 ELSE 0 END), 0) AS absent,
         COALESCE(SUM(CASE WHEN a.status = 'present' THEN COALESCE(a.wage, 0) ELSE 0 END), 0) AS wageCost
       FROM ${tableName} a
       JOIN sites s ON s.id = a.siteId
       JOIN workers w ON w.id = a.workerId
       WHERE a.date >= ? AND a.date < ?
       GROUP BY s.id, s.name
       ORDER BY s.name ASC;`,
      monthRange(month),
    );
    return mapRows<SiteMonthlyCount>(result);
  },
  // Earned per worker over all time (workers with no present days are absent from the result).
  async getWorkerTotals(): Promise<{ workerId: string; workerName: string; totalEarned: number }[]> {
    const result = await executeSql<any>(
      `SELECT w.id AS workerId, w.name AS workerName,
         COALESCE(SUM(COALESCE(a.wage, 0)), 0) AS totalEarned
       FROM ${tableName} a
       JOIN workers w ON w.id = a.workerId
       WHERE a.status = 'present'
       GROUP BY w.id, w.name;`,
    );
    return mapRows(result);
  },
  async getWorkerMonthlyStats(month: string): Promise<WorkerMonthlyStat[]> {
    const result = await executeSql<any>(
      `SELECT
         w.id AS workerId,
         w.name AS workerName,
         w.dailyWage AS dailyWage,
         COALESCE(SUM(CASE WHEN a.status = 'present' THEN 1 ELSE 0 END), 0) AS presentDays,
         COALESCE(SUM(CASE WHEN a.status = 'absent' THEN 1 ELSE 0 END), 0) AS absentDays,
         COALESCE(SUM(CASE WHEN a.status = 'present' THEN COALESCE(a.wage, 0) ELSE 0 END), 0) AS totalEarned
       FROM ${tableName} a
       JOIN workers w ON w.id = a.workerId
       WHERE a.date >= ? AND a.date < ?
       GROUP BY w.id, w.name, w.dailyWage
       ORDER BY w.name ASC;`,
      monthRange(month),
    );
    return mapRows<WorkerMonthlyStat>(result);
  },
  async getWorkerDailyCounts(date: string): Promise<WorkerDailyCount[]> {
    const result = await executeSql<any>(
      `SELECT
         w.id AS workerId,
         w.name AS workerName,
         w.dailyWage AS dailyWage,
         COALESCE(SUM(CASE WHEN a.status = 'present' THEN 1 ELSE 0 END), 0) AS present,
         COALESCE(SUM(CASE WHEN a.status = 'absent' THEN 1 ELSE 0 END), 0) AS absent,
         COALESCE(SUM(CASE WHEN a.status = 'present' THEN COALESCE(a.wage, 0) ELSE 0 END), 0) AS wageCost,
         COALESCE(COUNT(DISTINCT a.siteId), 0) AS siteCount
       FROM ${tableName} a
       JOIN workers w ON w.id = a.workerId
       WHERE a.date = ?
       GROUP BY w.id, w.name, w.dailyWage
       ORDER BY w.name ASC;`,
      [date],
    );
    return mapRows<WorkerDailyCount>(result);
  },
  async getWorkerDailySites(
    workerId: string,
    date: string,
  ): Promise<WorkerDailySite[]> {
    const result = await executeSql<any>(
      `SELECT
         a.status AS status,
         a.wage AS wage,
         s.id AS siteId,
         s.name AS siteName
       FROM ${tableName} a
       JOIN sites s ON s.id = a.siteId
       WHERE a.workerId = ? AND a.date = ?
       ORDER BY s.name ASC;`,
      [workerId, date],
    );
    return mapRows<WorkerDailySite>(result);
  },
  async listWorkedSitesByWorker(workerId: string): Promise<WorkerWorkedSite[]> {
    const result = await executeSql<any>(
      `SELECT
         s.id AS id,
         s.name AS name,
         COUNT(*) AS attendanceDays,
         MAX(a.date) AS lastWorkedDate
       FROM ${tableName} a
       JOIN sites s ON s.id = a.siteId
       WHERE a.workerId = ?
       GROUP BY s.id, s.name
       ORDER BY MAX(a.date) DESC, s.name ASC;`,
      [workerId],
    );
    return mapRows<WorkerWorkedSite>(result);
  },
  async getSiteMonthlySummary(
    siteId: string,
    month: string,
  ): Promise<WorkerMonthlyStat[]> {
    const result = await executeSql<any>(
      `SELECT
         w.id AS workerId,
         w.name AS workerName,
         w.dailyWage AS dailyWage,
         COALESCE(SUM(CASE WHEN a.status = 'present' THEN 1 ELSE 0 END), 0) AS presentDays,
         COALESCE(SUM(CASE WHEN a.status = 'absent' THEN 1 ELSE 0 END), 0) AS absentDays,
         COALESCE(SUM(CASE WHEN a.status = 'present' THEN COALESCE(a.wage, 0) ELSE 0 END), 0) AS totalEarned
       FROM ${tableName} a
       JOIN workers w ON w.id = a.workerId
       WHERE a.siteId = ? AND a.date >= ? AND a.date < ?
       GROUP BY w.id, w.name, w.dailyWage
       ORDER BY w.name ASC;`,
      [siteId, ...monthRange(month)],
    );
    return mapRows<WorkerMonthlyStat>(result);
  },
  async getWorkerMonthlySites(
    workerId: string,
    month: string,
  ): Promise<WorkerMonthlySite[]> {
    const result = await executeSql<any>(
      `SELECT
         s.id AS siteId,
         s.name AS siteName,
         COALESCE(SUM(CASE WHEN a.status = 'present' THEN 1 ELSE 0 END), 0) AS presentDays,
         COALESCE(SUM(CASE WHEN a.status = 'absent' THEN 1 ELSE 0 END), 0) AS absentDays,
         COALESCE(SUM(CASE WHEN a.status = 'present' THEN COALESCE(a.wage, 0) ELSE 0 END), 0) AS totalEarned
       FROM ${tableName} a
       JOIN sites s ON s.id = a.siteId
       JOIN workers w ON w.id = a.workerId
       WHERE a.workerId = ? AND a.date >= ? AND a.date < ?
       GROUP BY s.id, s.name
       ORDER BY s.name ASC;`,
      [workerId, ...monthRange(month)],
    );
    return mapRows<WorkerMonthlySite>(result);
  },
};
