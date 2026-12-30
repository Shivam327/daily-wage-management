import {
  AttendanceRepository,
  SiteExpenseRepository,
  SiteIncomeRepository,
  WorkerPaymentRepository,
} from "@/repositories";

export interface SiteSummary {
  totalIncome: number;
  totalExpenses: number;
  totalWorkerPayments: number;
  estimatedLaborCost: number;
  profitOrLoss: number;
}

type Amounted = { amount: number };

export const SiteSummaryBuilder = {
  fromRows(
    incomeRows: Amounted[],
    expenseRows: Amounted[],
    paymentRows: Amounted[],
    attendanceRows: { status: string; wage?: number | null }[],
  ): SiteSummary {
    const sum = (rows: Amounted[]) => rows.reduce((t, r) => t + r.amount, 0);
    const totalIncome = sum(incomeRows);
    const totalExpenses = sum(expenseRows);
    const totalWorkerPayments = sum(paymentRows);
    const estimatedLaborCost = attendanceRows.reduce(
      (t, r) => (r.status === "present" ? t + (r.wage ?? 0) : t),
      0,
    );
    return {
      totalIncome,
      totalExpenses,
      totalWorkerPayments,
      estimatedLaborCost,
      profitOrLoss: totalIncome - totalExpenses - totalWorkerPayments,
    };
  },

  async buildForMonth(siteId: string, month: string): Promise<SiteSummary> {
    const [incomeRows, expenseRows, paymentRows, attendanceRows] =
      await Promise.all([
        SiteIncomeRepository.listBySiteAndMonth(siteId, month),
        SiteExpenseRepository.listBySiteAndMonth(siteId, month),
        WorkerPaymentRepository.listBySiteAndMonth(siteId, month),
        AttendanceRepository.listBySiteAndMonth(siteId, month),
      ]);
    return SiteSummaryBuilder.fromRows(
      incomeRows,
      expenseRows,
      paymentRows,
      attendanceRows,
    );
  },
};
