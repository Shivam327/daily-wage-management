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
  totalPaid: number;
}): WorkerSummary => {
  const totalEarned = params.presentDays * params.dailyWage;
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
    const presentDays = attendanceRows.filter(
      (attendanceRow) => attendanceRow.status === "present",
    ).length;
    const totalPaid = paymentRows.reduce(
      (sum, paymentRow) => sum + paymentRow.amount,
      0,
    );
    return createSummary({
      presentDays,
      dailyWage,
      totalPaid,
    });
  },
  async buildAllTime(workerId: string, dailyWage: number): Promise<WorkerSummary> {
    const [attendanceRows, paymentRows] = await Promise.all([
      AttendanceRepository.listByWorker(workerId),
      WorkerPaymentRepository.listByWorker(workerId),
    ]);
    const presentDays = attendanceRows.filter(
      (attendanceRow) => attendanceRow.status === "present",
    ).length;
    const totalPaid = paymentRows.reduce(
      (sum, paymentRow) => sum + paymentRow.amount,
      0,
    );
    return createSummary({
      presentDays,
      dailyWage,
      totalPaid,
    });
  },
};
