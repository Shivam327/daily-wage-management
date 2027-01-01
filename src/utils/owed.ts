import { round2 } from "@/utils/formatters";

export type WorkerOwed = { workerId: string; workerName: string; owed: number };

// Per worker: earned minus paid over all time. A worker paid ahead (advance) owes nothing and does not reduce others.
export const workersOwed = (
  totals: { workerId: string; workerName: string; totalEarned: number }[],
  paidByWorker: ReadonlyMap<string, number>,
  top = 3,
): { total: number; top: WorkerOwed[] } => {
  const rows = totals
    .map((t) => ({ workerId: t.workerId, workerName: t.workerName, owed: round2(t.totalEarned - (paidByWorker.get(t.workerId) ?? 0)) }))
    .filter((r) => r.owed > 0)
    .sort((a, b) => b.owed - a.owed || a.workerName.localeCompare(b.workerName));
  return { total: round2(rows.reduce((s, r) => s + r.owed, 0)), top: rows.slice(0, top) };
};
