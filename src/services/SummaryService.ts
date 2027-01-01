import { loadBillRows } from "@/components/domain/bills/SiteBillsTab";
import { runMigrations } from "@/db/migrations";
import {
  AttendanceRepository,
  BillRepository,
  SiteExpenseRepository,
  SiteIncomeRepository,
  WorkerPaymentRepository,
} from "@/repositories";
import { PinLockService } from "@/services/PinLockService";
import { billTotals } from "@/utils/billMath";
import { getCurrentMonth } from "@/utils/date";
import { formatMoney } from "@/utils/formatters";
import { workersOwed } from "@/utils/owed";

export type WidgetNumbers = { net: string; clientsOwe: string; workersOwed: string } | null;

const sum = (rows: { amount: number }[]): number => rows.reduce((t, r) => t + r.amount, 0);

// Same formulas as Home. Returns null (amounts hidden) while the PIN lock is on, so the widget never leaks money on the home screen.
export const getWidgetNumbers = async (): Promise<WidgetNumbers> => {
  await runMigrations();
  if (await PinLockService.isEnabled()) return null;
  const month = getCurrentMonth();
  const [incomes, expenses, payments, totals, paid, bills] = await Promise.all([
    SiteIncomeRepository.listByMonth(month),
    SiteExpenseRepository.listByMonth(month),
    WorkerPaymentRepository.listByMonth(month),
    AttendanceRepository.getWorkerTotals(),
    WorkerPaymentRepository.getPaidByWorker(),
    BillRepository.listAll(),
  ]);
  const rows = await loadBillRows(bills.filter((b) => b.docType === "bill" && b.status !== "draft"));
  return {
    net: formatMoney(sum(incomes) - sum(expenses) - sum(payments)),
    clientsOwe: formatMoney(Math.max(0, billTotals(rows).balance)),
    workersOwed: formatMoney(workersOwed(totals, paid).total),
  };
};
