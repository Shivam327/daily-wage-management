import type {
  Attendance,
  Site,
  SiteExpense,
  SiteIncome,
  Worker,
  WorkerPayment,
} from "@/models";
import type { MonthlyValue, NamedValue } from "@/components";

const MONTH_LABELS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

const monthKeyToLabel = (monthKey: string): string => {
  const parts = monthKey.split("-");
  if (parts.length !== 2) return monthKey;
  const month = Number(parts[1]);
  if (!Number.isFinite(month) || month < 1 || month > 12) return monthKey;
  return MONTH_LABELS[month - 1];
};

const buildMonthlySeries = (
  monthTotals: ReadonlyMap<string, number>,
  rangeMonths: number,
): MonthlyValue[] => {
  if (rangeMonths <= 0) {
    return [];
  }
  const allMonths = Array.from(monthTotals.keys()).sort();
  const windowMonths = allMonths.slice(
    Math.max(0, allMonths.length - rangeMonths),
  );
  return windowMonths.map((monthKey) => ({
    monthKey,
    label: monthKeyToLabel(monthKey),
    value: monthTotals.get(monthKey) ?? 0,
  }));
};

export const buildMonthlyIncomeSeries = (
  incomes: SiteIncome[],
  rangeMonths: number,
): MonthlyValue[] => {
  const totals = new Map<string, number>();
  for (const income of incomes) {
    const previousValue = totals.get(income.month) ?? 0;
    totals.set(income.month, previousValue + income.amount);
  }
  return buildMonthlySeries(totals, rangeMonths);
};

export const buildMonthlyExpenseSeries = (
  expenses: SiteExpense[],
  rangeMonths: number,
): MonthlyValue[] => {
  const totals = new Map<string, number>();
  for (const expense of expenses) {
    const previousValue = totals.get(expense.month) ?? 0;
    totals.set(expense.month, previousValue + expense.amount);
  }
  return buildMonthlySeries(totals, rangeMonths);
};

export const buildMonthlyWorkerPaymentSeries = (
  payments: WorkerPayment[],
  rangeMonths: number,
): MonthlyValue[] => {
  const totals = new Map<string, number>();
  for (const payment of payments) {
    const previousValue = totals.get(payment.month) ?? 0;
    totals.set(payment.month, previousValue + payment.amount);
  }
  return buildMonthlySeries(totals, rangeMonths);
};

export const buildTopSitesByIncome = (
  incomes: SiteIncome[],
  sites: Site[],
  limit: number,
): NamedValue[] => {
  const siteNameById = new Map<string, string>(
    sites.map((site) => [site.id, site.name]),
  );
  const totals = new Map<string, number>();
  for (const income of incomes) {
    const previousValue = totals.get(income.siteId) ?? 0;
    totals.set(income.siteId, previousValue + income.amount);
  }
  return Array.from(totals.entries())
    .map(([siteId, value]) => ({
      label: siteNameById.get(siteId) ?? "Unknown site",
      value,
    }))
    .sort((firstItem, secondItem) => secondItem.value - firstItem.value)
    .slice(0, limit);
};

export const buildTopSitesByExpense = (
  expenses: SiteExpense[],
  sites: Site[],
  limit: number,
): NamedValue[] => {
  const siteNameById = new Map<string, string>(
    sites.map((site) => [site.id, site.name]),
  );
  const totals = new Map<string, number>();
  for (const expense of expenses) {
    const previousValue = totals.get(expense.siteId) ?? 0;
    totals.set(expense.siteId, previousValue + expense.amount);
  }
  return Array.from(totals.entries())
    .map(([siteId, value]) => ({
      label: siteNameById.get(siteId) ?? "Unknown site",
      value,
    }))
    .sort((firstItem, secondItem) => secondItem.value - firstItem.value)
    .slice(0, limit);
};

export const buildTopWorkersByAttendance = (
  attendanceRows: Attendance[],
  workers: Worker[],
  limit: number,
): NamedValue[] => {
  const workerNameById = new Map<string, string>(
    workers.map((worker) => [worker.id, worker.name]),
  );
  const totals = new Map<string, number>();
  for (const row of attendanceRows) {
    const previousValue = totals.get(row.workerId) ?? 0;
    const increment = row.status === "present" ? 1 : 0;
    totals.set(row.workerId, previousValue + increment);
  }
  return Array.from(totals.entries())
    .map(([workerId, value]) => ({
      label: workerNameById.get(workerId) ?? "Unknown worker",
      value,
    }))
    .sort((firstItem, secondItem) => secondItem.value - firstItem.value)
    .slice(0, limit);
};

export const buildTopWorkersByPayments = (
  payments: WorkerPayment[],
  workers: Worker[],
  limit: number,
): NamedValue[] => {
  const workerNameById = new Map<string, string>(
    workers.map((worker) => [worker.id, worker.name]),
  );
  const totals = new Map<string, number>();
  for (const payment of payments) {
    const previousValue = totals.get(payment.workerId) ?? 0;
    totals.set(payment.workerId, previousValue + payment.amount);
  }
  return Array.from(totals.entries())
    .map(([workerId, value]) => ({
      label: workerNameById.get(workerId) ?? "Unknown worker",
      value,
    }))
    .sort((firstItem, secondItem) => secondItem.value - firstItem.value)
    .slice(0, limit);
};

export const buildSiteIncomeVsExpenseBreakdown = (
  incomes: SiteIncome[],
  expenses: SiteExpense[],
  siteId: string,
): NamedValue[] => {
  const siteIncomeTotal = incomes
    .filter((income) => income.siteId === siteId)
    .reduce((sum, income) => sum + income.amount, 0);
  const siteExpenseTotal = expenses
    .filter((expense) => expense.siteId === siteId)
    .reduce((sum, expense) => sum + expense.amount, 0);
  return [
    { label: "Income", value: siteIncomeTotal },
    { label: "Expense", value: siteExpenseTotal },
    { label: "Net (before labor)", value: siteIncomeTotal - siteExpenseTotal },
  ];
};

export const buildWorkerAttendanceBreakdown = (
  attendanceRows: Attendance[],
  workerId: string,
): MonthlyValue[] => {
  const monthTotals = new Map<string, number>();
  for (const row of attendanceRows) {
    if (row.workerId !== workerId) {
      continue;
    }
    const monthKey = row.date.slice(0, 7);
    const previousValue = monthTotals.get(monthKey) ?? 0;
    const increment = row.status === "present" ? 1 : 0;
    monthTotals.set(monthKey, previousValue + increment);
  }
  return buildMonthlySeries(monthTotals, 6);
};
