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

export const SiteSummaryBuilder = {
  async buildForMonth(siteId: string, month: string): Promise<SiteSummary> {
    const [incomeRows, expenseRows, paymentRows, attendanceRows] =
      await Promise.all([
        SiteIncomeRepository.listBySiteAndMonth(siteId, month),
        SiteExpenseRepository.listBySiteAndMonth(siteId, month),
        WorkerPaymentRepository.listBySiteAndMonth(siteId, month),
        AttendanceRepository.listBySiteAndMonth(siteId, month),
      ]);
    const totalIncome = incomeRows.reduce((sum, row) => sum + row.amount, 0);
    const totalExpenses = expenseRows.reduce((sum, row) => sum + row.amount, 0);
    const totalWorkerPayments = paymentRows.reduce(
      (sum, row) => sum + row.amount,
      0,
    );
    const estimatedLaborCost = attendanceRows.reduce((sum, row) => {
      if (row.status === "present") {
        return sum + row.workerDailyWage;
      }
      return sum;
    }, 0);
    const profitOrLoss = totalIncome - totalExpenses - totalWorkerPayments;
    return {
      totalIncome,
      totalExpenses,
      totalWorkerPayments,
      estimatedLaborCost,
      profitOrLoss,
    };
  },
  async buildAllTime(siteId: string): Promise<SiteSummary> {
    const [incomeRows, expenseRows, paymentRows, attendanceRows] =
      await Promise.all([
        SiteIncomeRepository.listBySite(siteId),
        SiteExpenseRepository.listBySite(siteId),
        WorkerPaymentRepository.listBySite(siteId),
        AttendanceRepository.listBySite(siteId),
      ]);
    const totalIncome = incomeRows.reduce((sum, row) => sum + row.amount, 0);
    const totalExpenses = expenseRows.reduce((sum, row) => sum + row.amount, 0);
    const totalWorkerPayments = paymentRows.reduce(
      (sum, row) => sum + row.amount,
      0,
    );
    const estimatedLaborCost = attendanceRows.reduce((sum, row) => {
      if (row.status === "present") {
        return sum + row.workerDailyWage;
      }
      return sum;
    }, 0);
    const profitOrLoss = totalIncome - totalExpenses - totalWorkerPayments;
    return {
      totalIncome,
      totalExpenses,
      totalWorkerPayments,
      estimatedLaborCost,
      profitOrLoss,
    };
  },
};
