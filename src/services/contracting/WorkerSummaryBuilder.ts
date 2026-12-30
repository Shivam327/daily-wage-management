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

export const WorkerSummaryBuilder = {
  async buildForMonth(
    workerId: string,
    month: string,
    dailyWage: number,
  ): Promise<WorkerSummary> {
    const [attendanceRows, paymentRows] = await Promise.all([
      AttendanceRepository.listByWorkerAndMonth(workerId, month),
      WorkerPaymentRepository.listByWorkerAndMonth(workerId, month),
    ]);
    const presentRows = attendanceRows.filter(
      (attendanceRow) => attendanceRow.status === "present",
    );
    const presentDays = presentRows.length;
    const totalEarned = presentRows.reduce(
      (sum, row) => sum + (row.wage ?? dailyWage),
      0,
    );
    const totalPaid = paymentRows.reduce(
      (sum, paymentRow) => sum + paymentRow.amount,
      0,
    );
    return createSummary({
      presentDays,
      dailyWage,
      totalEarned,
      totalPaid,
    });
  },
  async buildAllTime(workerId: string, dailyWage: number): Promise<WorkerSummary> {
    const [attendanceRows, paymentRows] = await Promise.all([
      AttendanceRepository.listByWorker(workerId),
      WorkerPaymentRepository.listByWorker(workerId),
    ]);
    const presentRows = attendanceRows.filter(
      (attendanceRow) => attendanceRow.status === "present",
    );
    const presentDays = presentRows.length;
    const totalEarned = presentRows.reduce(
      (sum, row) => sum + (row.wage ?? dailyWage),
      0,
    );
    const totalPaid = paymentRows.reduce(
      (sum, paymentRow) => sum + paymentRow.amount,
      0,
    );
    return createSummary({
      presentDays,
      dailyWage,
      totalEarned,
      totalPaid,
    });
  },
};
