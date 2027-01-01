import type {
  Attendance,
  Site,
  SiteExpense,
  SiteIncome,
  Worker,
  WorkerPayment,
} from "@/models";
import { addMonthsToMonthString, getCurrentMonth } from "@/utils/date";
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
  const [year, month] = monthKey.split("-");
  const index = Number(month) - 1;
  if (!(index >= 0 && index < 12)) return monthKey;
  return `${MONTH_LABELS[index]} ${year.slice(2)}`;
};

// Last N calendar months ending at the current month; months without data are 0.
const buildMonthlySeries = (
  monthTotals: ReadonlyMap<string, number>,
  rangeMonths: number,
): MonthlyValue[] => {
  if (rangeMonths <= 0) {
    return [];
  }
  const current = getCurrentMonth();
  return Array.from({ length: rangeMonths }, (_, i) => {
    const monthKey = addMonthsToMonthString(current, i - (rangeMonths - 1));
    return {
      monthKey,
      label: monthKeyToLabel(monthKey),
      value: monthTotals.get(monthKey) ?? 0,
    };
  });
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
    .filter(([, value]) => value > 0)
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
  rangeMonths: number,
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
  return buildMonthlySeries(monthTotals, rangeMonths);
};
