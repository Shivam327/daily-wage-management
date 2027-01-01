import { AttendanceRepository, WorkerPaymentRepository } from "@/repositories";

export interface WorkerSummary {
  presentDays: number;
  dailyWage: number;
  totalEarned: number;
  totalPaid: number;
  balance: number;
}

const createSummary = (params: {
  presentDays: number;
  dailyWage: number;
  totalEarned: number;
  totalPaid: number;
}): WorkerSummary => {
  const { totalEarned } = params;
  const balance = totalEarned - params.totalPaid;
  return {
    presentDays: params.presentDays,
    dailyWage: params.dailyWage,
    totalEarned,
    totalPaid: params.totalPaid,
    balance,
  };
};

type Dated = { date: string };

const summarize = (
  attendanceRows: { status: string; wage?: number | null }[],
  paymentRows: { amount: number }[],
  dailyWage: number,
): WorkerSummary => {
  const presentRows = attendanceRows.filter((row) => row.status === "present");
  return createSummary({
    presentDays: presentRows.length,
    dailyWage,
    totalEarned: presentRows.reduce((sum, row) => sum + (row.wage ?? dailyWage), 0),
    totalPaid: paymentRows.reduce((sum, row) => sum + row.amount, 0),
  });
};

export const WorkerSummaryBuilder = {
  async buildForMonth(workerId: string, month: string, dailyWage: number): Promise<WorkerSummary> {
    const [attendanceRows, paymentRows] = await Promise.all([
      AttendanceRepository.listByWorkerAndMonth(workerId, month),
      WorkerPaymentRepository.listByWorkerAndMonth(workerId, month),
    ]);
    return summarize(attendanceRows, paymentRows, dailyWage);
  },
  async buildAllTime(workerId: string, dailyWage: number): Promise<WorkerSummary> {
    const [attendanceRows, paymentRows] = await Promise.all([
      AttendanceRepository.listByWorker(workerId),
      WorkerPaymentRepository.listByWorker(workerId),
    ]);
    return summarize(attendanceRows, paymentRows, dailyWage);
  },
  // from/to are yyyy-MM-dd, inclusive.
  async buildForRange(workerId: string, from: string, to: string, dailyWage: number): Promise<WorkerSummary> {
    const inRange = <T extends Dated>(rows: T[]): T[] => rows.filter((r) => r.date >= from && r.date <= to);
    const [attendanceRows, paymentRows] = await Promise.all([
      AttendanceRepository.listByWorker(workerId),
      WorkerPaymentRepository.listByWorker(workerId),
    ]);
    return summarize(inRange(attendanceRows), inRange(paymentRows), dailyWage);
  },
};
