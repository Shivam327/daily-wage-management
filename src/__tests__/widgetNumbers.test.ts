const mockPin = jest.fn();
jest.mock("@/db/migrations", () => ({ runMigrations: jest.fn() }));
jest.mock("@/services/PinLockService", () => ({ PinLockService: { isEnabled: () => mockPin() } }));
jest.mock("@/components/domain/bills/SiteBillsTab", () => ({ loadBillRows: async () => [] }));
jest.mock("@/repositories", () => ({
  SiteIncomeRepository: { listByMonth: async () => [{ amount: 1000 }] },
  SiteExpenseRepository: { listByMonth: async () => [{ amount: 200 }] },
  WorkerPaymentRepository: { listByMonth: async () => [{ amount: 100 }], getPaidByWorker: async () => new Map() },
  AttendanceRepository: { getWorkerTotals: async () => [{ workerId: "w", workerName: "A", totalEarned: 500 }] },
  BillRepository: { listAll: async () => [] },
}));

import { getWidgetNumbers } from "@/services/SummaryService";

describe("getWidgetNumbers", () => {
  it("hides amounts while the PIN lock is on", async () => {
    mockPin.mockReturnValue(true);
    expect(await getWidgetNumbers()).toBeNull();
  });
  it("matches Home: net = income - expenses - worker payments, owed = earned - paid", async () => {
    mockPin.mockReturnValue(false);
    const n = await getWidgetNumbers();
    expect(n?.net).toContain("700");
    expect(n?.workersOwed).toContain("500");
  });
});
