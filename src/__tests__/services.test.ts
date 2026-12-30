import { addMonthsToMonthString, getCurrentMonth } from "@/utils/date";
import { buildMonthlyIncomeSeries } from "@/services/analytics/InsightsDataBuilder";

jest.mock("@/db/database", () => ({ executeSql: jest.fn(async () => ({ rows: { length: 0, _array: [] } })) }));
jest.mock("@/repositories", () => ({
  AttendanceRepository: { listByWorkerAndMonth: jest.fn(), listByWorker: jest.fn() },
  WorkerPaymentRepository: { listByWorkerAndMonth: jest.fn(), listByWorker: jest.fn() },
  SiteIncomeRepository: {},
  SiteExpenseRepository: {},
}));

import { AttendanceRepository, WorkerPaymentRepository } from "@/repositories";
import { SiteSummaryBuilder } from "@/services/contracting/SiteSummaryBuilder";
import { WorkerSummaryBuilder } from "@/services/contracting/WorkerSummaryBuilder";
import { BackupRepository } from "@/repositories/BackupRepository";
import { executeSql } from "@/db/database";

describe("monthly series", () => {
  it("returns N months ending now with gaps as 0", () => {
    const cur = getCurrentMonth();
    const prev2 = addMonthsToMonthString(cur, -2);
    const out = buildMonthlyIncomeSeries(
      [{ month: prev2, amount: 100 }, { month: prev2, amount: 50 }] as any,
      4,
    );
    expect(out).toHaveLength(4);
    expect(out[3].monthKey).toBe(cur);
    expect(out.map((o) => o.value)).toEqual([0, 150, 0, 0]);
    expect(buildMonthlyIncomeSeries([], 0)).toEqual([]);
  });
});

describe("summaries use wage snapshot", () => {
  it("SiteSummaryBuilder.fromRows sums row.wage for present rows only", () => {
    const s = SiteSummaryBuilder.fromRows(
      [{ amount: 1000 }],
      [{ amount: 200 }],
      [{ amount: 100 }],
      [
        { status: "present", wage: 500 },
        { status: "present", wage: 800 },
        { status: "absent", wage: 999 },
        { status: "present", wage: null },
      ],
    );
    expect(s.estimatedLaborCost).toBe(1300);
    expect(s.profitOrLoss).toBe(700);
  });

  it("WorkerSummaryBuilder ignores current wage when row.wage is set", async () => {
    (AttendanceRepository.listByWorker as jest.Mock).mockResolvedValue([
      { status: "present", wage: 500 },
      { status: "present", wage: 700 },
      { status: "absent", wage: 700 },
    ]);
    (WorkerPaymentRepository.listByWorker as jest.Mock).mockResolvedValue([{ amount: 300 }]);
    const a = await WorkerSummaryBuilder.buildAllTime("w", 600);
    const b = await WorkerSummaryBuilder.buildAllTime("w", 9999);
    expect(a.totalEarned).toBe(1200);
    expect(b.totalEarned).toBe(1200);
    expect(a.balance).toBe(900);
    expect(a.presentDays).toBe(2);
  });
});

describe("restoreFromBackupPayload", () => {
  it("rejects missing array before any DELETE", async () => {
    (executeSql as jest.Mock).mockClear();
    const bad = { workers: [], sites: [], siteTypes: [], attendance: [], siteIncome: [], siteExpenses: [] };
    await expect(BackupRepository.restoreFromBackupPayload(bad as any)).rejects.toThrow(/workerPayments/);
    expect(executeSql).not.toHaveBeenCalled();
  });
});
