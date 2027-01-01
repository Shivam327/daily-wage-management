const mockSql: { sql: string; params?: any[] }[] = [];
jest.mock("@/db/database", () => ({
  db: { prepareSync: () => ({ executeSync: () => {} }) },
  executeSql: jest.fn(async (sql: string, params?: any[]) => {
    mockSql.push({ sql, params });
    if (sql.startsWith("SELECT value FROM meta")) return { rows: { length: 1, item: () => ({ value: "99" }), _array: [] } };
    return { rows: { length: 0, _array: [] } };
  }),
}));

import { runMigrations } from "@/db/migrations";
import { AttendanceRepository } from "@/repositories/AttendanceRepository";
import { SiteExpenseRepository } from "@/repositories/SiteExpenseRepository";
import { SiteIncomeRepository } from "@/repositories/SiteIncomeRepository";
import { WorkerPaymentRepository } from "@/repositories/WorkerPaymentRepository";

describe("Insights period queries", () => {
  it("push the start month into SQL instead of loading every row", async () => {
    mockSql.length = 0;
    await SiteIncomeRepository.listSince("2026-07");
    await SiteExpenseRepository.listSince("2026-07");
    await WorkerPaymentRepository.listSince("2026-07");
    await AttendanceRepository.listSince("2026-07-01");
    expect(mockSql).toHaveLength(4);
    for (const q of mockSql.slice(0, 3)) {
      expect(q.sql).toContain("WHERE month >= ?");
      expect(q.params).toEqual(["2026-07"]);
    }
    expect(mockSql[3].sql).toContain("WHERE date >= ?");
    expect(mockSql[3].params).toEqual(["2026-07-01"]);
  });
});

describe("schema", () => {
  it("indexes attendance by date alone (Home and Attendance filter on it)", async () => {
    mockSql.length = 0;
    await runMigrations();
    expect(mockSql.some((q) => q.sql.includes("idx_attendance_date ON attendance (date)"))).toBe(true);
  });
});
