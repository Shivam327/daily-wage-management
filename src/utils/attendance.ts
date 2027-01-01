import type { Worker } from "@/models";

/** Absent = active workers with no present row for the day (absent rows are never stored). */
export const splitWorkersByPresence = (workers: Worker[], presentIds: string[]): { present: Worker[]; absent: Worker[] } => {
  const ids = new Set(presentIds);
  return { present: workers.filter((w) => ids.has(w.id)), absent: workers.filter((w) => !ids.has(w.id)) };
};
