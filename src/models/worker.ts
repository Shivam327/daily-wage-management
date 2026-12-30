import type { WorkerStatus } from "./types";

export interface Worker {
  id: string;
  name: string;
  phone: string;
  dailyWage: number;
  notes?: string | null;
  status: WorkerStatus;
  createdAt: string;
  updatedAt: string;
}
