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

import { applyCustomRange, getStatementPeriod } from "@/utils/statement";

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

  it("WorkerSummaryBuilder.buildForRange keeps only rows inside from..to (inclusive)", async () => {
    (AttendanceRepository.listByWorker as jest.Mock).mockResolvedValue([
      { date: "2026-12-09", status: "present", wage: 500 },
      { date: "2026-12-10", status: "present", wage: 500 },
      { date: "2026-12-15", status: "present", wage: null },
      { date: "2026-12-16", status: "present", wage: 500 },
    ]);
    (WorkerPaymentRepository.listByWorker as jest.Mock).mockResolvedValue([
      { date: "2026-12-09", amount: 100 },
      { date: "2026-12-12", amount: 300 },
    ]);
    const r = await WorkerSummaryBuilder.buildForRange("w", "2026-12-10", "2026-12-15", 600);
    expect(r.presentDays).toBe(2);
    expect(r.totalEarned).toBe(1100); // 500 + current wage 600 for the row without a wage
    expect(r.totalPaid).toBe(300);
  });

  it("getStatementPeriod labels a custom range and applyCustomRange filters rows", () => {
    const p = { scope: "custom" as const, from: "2026-12-01", to: "2026-12-15" };
    expect(getStatementPeriod(p, "2026-12").period).toBe("Dec 01, 2026 - Dec 15, 2026");
    const rows = [{ date: "2026-11-30" }, { date: "2026-12-15" }, { date: "2026-12-16" }];
    expect(applyCustomRange(rows, p)).toEqual([{ date: "2026-12-15" }]);
    expect(applyCustomRange(rows, { scope: "allTime" })).toHaveLength(3);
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

describe("getMonthRange", () => {
  it("returns the true last day, including December and leap February", () => {
    const { getMonthRange } = require("@/utils/statement");
    expect(getMonthRange("2026-12").endDate).toBe("2026-12-31");
    expect(getMonthRange("2024-02").endDate).toBe("2024-02-29");
    expect(getMonthRange("2026-02").endDate).toBe("2026-02-28");
    expect(getMonthRange("2026-04").endDate).toBe("2026-04-30");
  });
});

describe("formatDays", () => {
  it("pluralises", () => {
    const { formatDays } = require("@/utils/formatters");
    expect(formatDays(1)).toBe("1 day");
    expect(formatDays(0)).toBe("0 days");
    expect(formatDays(2)).toBe("2 days");
  });
});

describe("pdf file names", () => {
  it("strips invalid characters and builds the statement name", () => {
    const { safeFileName, statementFileName } = require("@/utils/formatters");
    expect(safeFileName('A/B: "C"?')).toBe("A B C");
    expect(statementFileName("Hardik Parekh", "December 2026")).toBe("Statement - Hardik Parekh - December 2026.pdf");
    expect(safeFileName("x".repeat(200)).length).toBe(80);
  });
});

describe("splitWorkersByPresence", () => {
  it("lists workers without a present row as absent", () => {
    const { splitWorkersByPresence } = require("@/utils/attendance");
    const ws = [{ id: "a" }, { id: "b" }, { id: "c" }];
    const r = splitWorkersByPresence(ws, ["b", "b", "x"]);
    expect(r.present.map((w: any) => w.id)).toEqual(["b"]);
    expect(r.absent.map((w: any) => w.id)).toEqual(["a", "c"]);
  });
});

describe("billTotals", () => {
  const { billTotals } = require("@/utils/billMath");
  const row = (docType: string, status: string, total: number, paid: number) => ({ bill: { docType }, status, total, paid });
  it("counts sent bills only and reports overpayment as negative balance", () => {
    const t = billTotals([row("bill", "paid", 360, 550), row("bill", "draft", 800, 0), row("quotation", "sent", 99, 0)]);
    expect(t).toEqual({ billed: 360, received: 550, balance: -190, any: true });
  });
});

describe("growing bills", () => {
  const { isBillEditable, deriveBillStatus } = require("@/utils/billMath");
  it("only sent quotations are locked", () => {
    expect(isBillEditable({ status: "draft", docType: "bill" })).toBe(true);
    expect(isBillEditable({ status: "sent", docType: "bill" })).toBe(true);
    expect(isBillEditable({ status: "draft", docType: "quotation" })).toBe(true);
    expect(isBillEditable({ status: "sent", docType: "quotation" })).toBe(false);
  });
  it("a paid bill becomes part paid when work is added", () => {
    expect(deriveBillStatus("sent", 360, 360)).toBe("paid");
    expect(deriveBillStatus("sent", 860, 360)).toBe("part_paid");
  });
});
